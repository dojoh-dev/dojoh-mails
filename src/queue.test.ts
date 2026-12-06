import { describe, expect, it } from "bun:test";

import type { OutboundEmail } from "./contracts";
import { getMailJobId, getMailQueueConfig } from "./queue";

describe("mail queue configuration", () => {
	it("defaults to one email every five seconds", () => {
		expect(getMailQueueConfig({})).toEqual({
			connection: { host: "localhost", port: 6379 },
			limiter: { max: 1, duration: 5_000 },
		});
	});

	it("supports a configured delivery window and Redis credentials", () => {
		expect(
			getMailQueueConfig({
				MAILS_REDIS_HOST: "redis",
				MAILS_REDIS_PORT: "6380",
				MAILS_REDIS_PASSWORD: "redis-password",
				MAILS_RATE_LIMIT_MAX: "3",
				MAILS_RATE_LIMIT_DURATION_MS: "60000",
			}),
		).toEqual({
			connection: {
				host: "redis",
				port: 6380,
				password: "redis-password",
			},
			limiter: { max: 3, duration: 60_000 },
		});
	});

	it("rejects invalid rate limits instead of silently disabling throttling", () => {
		expect(() =>
			getMailQueueConfig({ MAILS_RATE_LIMIT_MAX: "0" }),
		).toThrow("MAILS_RATE_LIMIT_MAX must be a positive integer.");
	});

	it("uses a deterministic safe BullMQ job id for duplicate requests", () => {
		const email: OutboundEmail = {
			to: "player@example.com",
			subject: "Welcome",
			text: "Welcome",
			html: "<p>Welcome</p>",
		};
		const id = getMailJobId(email);

		expect(id).toHaveLength(64);
		expect(getMailJobId(email)).toBe(id);
		expect(id).not.toContain(":");
	});
});
