import { createHash } from "node:crypto";
import { Queue, Worker } from "bullmq";

import type { OutboundEmail } from "./contracts";
import type { DeliverEmail } from "./provider";

const QUEUE_NAME = "outbound-mail";
const MAX_DELIVERY_ATTEMPTS = 8;
const RETRY_DELAY_MS = 5_000;
const RETAINED_JOB_COUNT = 10_000;

function positiveInteger(
	environment: Record<string, string | undefined>,
	name: string,
	defaultValue: number,
) {
	const value = environment[name]?.trim();
	if (!value) return defaultValue;

	const parsed = Number(value);
	if (!Number.isSafeInteger(parsed) || parsed < 1) {
		throw new Error(`${name} must be a positive integer.`);
	}
	return parsed;
}

export function getMailQueueConfig(
	environment: Record<string, string | undefined>,
) {
	const host = environment.MAILS_REDIS_HOST?.trim() || "localhost";
	const password = environment.MAILS_REDIS_PASSWORD?.trim();
	return {
		connection: {
			host,
			port: positiveInteger(environment, "MAILS_REDIS_PORT", 6379),
			...(password ? { password } : {}),
		},
		limiter: {
			max: positiveInteger(environment, "MAILS_RATE_LIMIT_MAX", 1),
			duration: positiveInteger(
				environment,
				"MAILS_RATE_LIMIT_DURATION_MS",
				5_000,
			),
		},
	};
}

export function getMailJobId(email: OutboundEmail) {
	return createHash("sha256").update(JSON.stringify(email)).digest("hex");
}

export async function createMailQueue(
	environment: Record<string, string | undefined>,
	deliver: DeliverEmail,
) {
	const { connection, limiter } = getMailQueueConfig(environment);
	const queue = new Queue<OutboundEmail>(QUEUE_NAME, { connection });
	const worker = new Worker<OutboundEmail>(
		QUEUE_NAME,
		async (job) => deliver(job.data),
		{
			connection,
			concurrency: 1,
			limiter,
		},
	);

	queue.on("error", (error) => {
		console.error("Mail queue Redis error", { name: error.name });
	});
	worker.on("error", (error) => {
		console.error("Mail worker error", { name: error.name });
	});
	worker.on("failed", (job, error) => {
		console.error("Mail delivery attempt failed", {
			jobId: job?.id,
			attemptsMade: job?.attemptsMade,
			name: error.name,
		});
	});

	try {
		await Promise.all([queue.waitUntilReady(), worker.waitUntilReady()]);
	} catch (error) {
		await Promise.allSettled([worker.close(), queue.close()]);
		throw error;
	}

	return {
		async enqueue(email: OutboundEmail) {
			const job = await queue.add("deliver", email, {
				jobId: getMailJobId(email),
				attempts: MAX_DELIVERY_ATTEMPTS,
				backoff: { type: "exponential", delay: RETRY_DELAY_MS },
				removeOnComplete: { count: RETAINED_JOB_COUNT },
				removeOnFail: { count: RETAINED_JOB_COUNT },
			});
			return job.id ?? getMailJobId(email);
		},
		async close() {
			await Promise.all([worker.close(), queue.close()]);
		},
	};
}
