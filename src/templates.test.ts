import { describe, expect, it } from "bun:test";

import { MailRequestSchema } from "./contracts";
import { renderEmail } from "./templates";

const templateTokens = [
	"#000000",
	"#9955ff",
	"Public Sans",
	"Bitcount Single",
	"border-radius: 18px",
	"max-width: 600px",
];

describe("dojoh transactional email templates", () => {
	it("renders the verification code safely with the shared reference layout", () => {
		const request = MailRequestSchema.parse({
			template: "account-verification",
			to: "player@example.com",
			data: { nickname: "<player>", code: "012345", userId: 42 },
		});
		const email = renderEmail(request);

		expect(email.subject).toBe("Your dojoh.dev verification code");
		expect(email.html).toContain("ACCOUNT VERIFICATION");
		expect(email.html).toContain("Hi &lt;player&gt;");
		expect(email.html).toContain("012345");
		expect(email.html).toContain(
			"https://dojoh.dev/verify-email?userId=42",
		);
		for (const token of templateTokens) {
			expect(email.html).toContain(token);
		}
	});

	it("renders tournament messages through the same shared layout", () => {
		const requests = [
			{
				template: "tournament-matchup",
				to: "player@example.com",
				data: {
					recipientNickname: "player",
					tournamentName: "Autumn Cup",
					roundNumber: 2,
					roundName: "Semifinals",
					opponentNickname: "<rival>",
					opponentAvatarUrl: "https://cdn.example/avatar.png",
					scheduledMatchTime: "2026-12-06T18:30:00.000Z",
					checkinDeadline: "2026-12-06T18:45:00.000Z",
					matchLobbyUrl:
						"https://dojoh.dev/-/tournaments/abc?matchId=12",
				},
			},
			{
				template: "tournament-check-in-reminder",
				to: "player@example.com",
				data: {
					recipientNickname: "player",
					tournamentName: "Autumn Cup",
					roundNumber: 2,
					roundName: "Semifinals",
					opponentNickname: "rival",
					checkinDeadline: "2026-12-06T18:45:00.000Z",
					matchLobbyUrl:
						"https://dojoh.dev/-/tournaments/abc?matchId=12",
				},
			},
			{
				template: "tournament-winner-reward",
				to: "player@example.com",
				data: {
					recipientNickname: "player",
					tournamentName: "Autumn Cup",
					placement: 1,
					reward: "25 cups",
				},
			},
		];

		for (const payload of requests) {
			const email = renderEmail(MailRequestSchema.parse(payload));
			for (const token of templateTokens) {
				expect(email.html).toContain(token);
			}
		}
	});

	it("rejects malformed or unknown template payloads", () => {
		expect(
			MailRequestSchema.safeParse({
				template: "tournament-matchup",
				to: "player@example.com",
				data: { opponentNickname: "rival" },
			}).success,
		).toBe(false);
	});
});
