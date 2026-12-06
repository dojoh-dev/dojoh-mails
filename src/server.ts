import { timingSafeEqual } from "node:crypto";

import { MailRequestSchema, type OutboundEmail } from "./contracts";
import { createMailProvider } from "./provider";
import { createMailQueue } from "./queue";
import { renderEmail } from "./templates";

const MAX_BODY_BYTES = 64 * 1024;
const INTERNAL_SECRET_HEADER = "x-internal-secret";

type EnqueueEmail = (email: OutboundEmail) => Promise<string>;

function jsonResponse(body: unknown, status = 200) {
	return Response.json(body, { status });
}

function hasValidSecret(provided: string | null, expected: string) {
	if (!provided) return false;
	const providedBytes = Buffer.from(provided);
	const expectedBytes = Buffer.from(expected);
	return (
		providedBytes.byteLength === expectedBytes.byteLength &&
		timingSafeEqual(providedBytes, expectedBytes)
	);
}

export function createMailHandler(secret: string, enqueue: EnqueueEmail) {
	return async (request: Request): Promise<Response> => {
		const url = new URL(request.url);
		if (url.pathname === "/health" && request.method === "GET") {
			return jsonResponse({ status: "ok" });
		}
		if (url.pathname !== "/send") {
			return jsonResponse({ error: "Not found" }, 404);
		}
		if (request.method !== "POST") {
			return new Response(JSON.stringify({ error: "Method not allowed" }), {
				status: 405,
				headers: { Allow: "POST", "Content-Type": "application/json" },
			});
		}
		if (!hasValidSecret(request.headers.get(INTERNAL_SECRET_HEADER), secret)) {
			return jsonResponse({ error: "Unauthorized" }, 401);
		}

		const contentLength = Number(request.headers.get("content-length") ?? "0");
		if (contentLength > MAX_BODY_BYTES) {
			return jsonResponse({ error: "Request body is too large" }, 413);
		}

		const body = await request.text();
		if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
			return jsonResponse({ error: "Request body is too large" }, 413);
		}

		let payload: unknown;
		try {
			payload = JSON.parse(body);
		} catch {
			return jsonResponse({ error: "Request body must be valid JSON" }, 400);
		}

		const parsed = MailRequestSchema.safeParse(payload);
		if (!parsed.success) {
			return jsonResponse({ error: "Invalid email request" }, 400);
		}

		const rendered = renderEmail(parsed.data);
		const email: OutboundEmail = {
			to: parsed.data.to,
			...rendered,
		};
		try {
			const jobId = await enqueue(email);
			return jsonResponse({ status: "queued", jobId }, 202);
		} catch (error) {
			console.error("Email queue request failed", {
				name: error instanceof Error ? error.name : "UnknownError",
			});
			return jsonResponse({ error: "Email queue unavailable" }, 503);
		}
	};
}

function requiredSecret(environment: Record<string, string | undefined>) {
	const secret = environment.MAILS_SERVICE_SECRET?.trim();
	if (!secret || secret.length < 32) {
		throw new Error("MAILS_SERVICE_SECRET must contain at least 32 characters.");
	}
	return secret;
}

function getPort(environment: Record<string, string | undefined>) {
	const port = Number(environment.MAILS_PORT ?? "3001");
	if (!Number.isInteger(port) || port < 1 || port > 65_535) {
		throw new Error("MAILS_PORT must be a valid TCP port.");
	}
	return port;
}

export async function startServer() {
	const secret = requiredSecret(process.env);
	const port = getPort(process.env);
	const provider = createMailProvider(process.env);
	const mailQueue = await createMailQueue(process.env, provider);

	const server = Bun.serve({
		hostname: "0.0.0.0",
		port,
		fetch: createMailHandler(secret, mailQueue.enqueue),
	});
	console.log(`dojoh-mails listening on internal port ${port}`);

	const shutdown = async () => {
		server.stop();
		await mailQueue.close();
	};
	process.once("SIGINT", () => void shutdown());
	process.once("SIGTERM", () => void shutdown());
}

if (import.meta.main) {
	startServer().catch((error: unknown) => {
		console.error("Could not start dojoh-mails", {
			name: error instanceof Error ? error.name : "UnknownError",
		});
		process.exitCode = 1;
	});
}
