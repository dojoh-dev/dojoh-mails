import { describe, expect, it, mock } from "bun:test";

import type { OutboundEmail } from "./contracts";
import { createMailHandler } from "./server";

const secret = "test-secret-with-more-than-thirty-two-characters";

function sendRequest(body: unknown, token = secret) {
	return new Request("http://dojoh-mails/send", {
		method: "POST",
		headers: {
			"content-type": "application/json",
			"x-internal-secret": token,
		},
		body: JSON.stringify(body),
	});
}

describe("mail HTTP service", () => {
	it("exposes a health endpoint without SMTP credentials", async () => {
		const handler = createMailHandler(secret, mock(async () => "test-job-id"));
		const response = await handler(
			new Request("http://dojoh-mails/health"),
		);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ status: "ok" });
	});

	it("requires the internal secret before accepting mail", async () => {
		const enqueue = mock(async (_email: OutboundEmail) => "test-job-id");
		const handler = createMailHandler(secret, enqueue);
		const response = await handler(
			sendRequest(
				{
					template: "account-verification",
					to: "player@example.com",
					data: { nickname: "player", code: "012345", userId: 1 },
				},
				"wrong-secret",
			),
		);

		expect(response.status).toBe(401);
		expect(enqueue).not.toHaveBeenCalled();
	});

	it("validates requests and queues the rendered template", async () => {
		const queued: OutboundEmail[] = [];
		const handler = createMailHandler(secret, async (email) => {
			queued.push(email);
			return "test-job-id";
		});
		const response = await handler(
			sendRequest({
				template: "account-verification",
				to: "player@example.com",
				data: { nickname: "player", code: "012345", userId: 1 },
			}),
		);

		expect(response.status).toBe(202);
		expect(await response.json()).toEqual({
			status: "queued",
			jobId: "test-job-id",
		});
		expect(queued).toHaveLength(1);
		expect(queued[0]?.to).toBe("player@example.com");
		expect(queued[0]?.html).toContain("012345");
	});

	it("returns a queue error without exposing internal details", async () => {
		const handler = createMailHandler(secret, async () => {
			throw new Error("private Redis diagnostic");
		});
		const response = await handler(
			sendRequest({
				template: "account-verification",
				to: "player@example.com",
				data: { nickname: "player", code: "012345", userId: 1 },
			}),
		);

		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({
			error: "Email queue unavailable",
		});
	});
});
