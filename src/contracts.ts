import { z } from "zod";

const recipient = z.string().email().max(320);
const displayName = z.string().trim().min(1).max(100);
const httpsUrl = z
	.string()
	.url()
	.refine((value) => {
		try {
			return new URL(value).protocol === "https:";
		} catch {
			return false;
		}
	});

export const MailRequestSchema = z.discriminatedUnion("template", [
	z
		.object({
			template: z.literal("account-verification"),
			to: recipient,
			data: z
				.object({
					nickname: displayName,
					code: z.string().regex(/^\d{6}$/),
					userId: z.number().int().positive(),
				})
				.strict(),
		})
		.strict(),
	z
		.object({
			template: z.literal("tournament-matchup"),
			to: recipient,
			data: z
				.object({
					recipientNickname: displayName,
					tournamentName: displayName,
					roundNumber: z.number().int().positive(),
					roundName: z.string().trim().min(1).max(100),
					opponentNickname: displayName,
					opponentAvatarUrl: httpsUrl.optional(),
					scheduledMatchTime: z.string().datetime(),
					checkinDeadline: z.string().datetime(),
					matchLobbyUrl: httpsUrl,
				})
				.strict(),
		})
		.strict(),
	z
		.object({
			template: z.literal("tournament-check-in-reminder"),
			to: recipient,
			data: z
				.object({
					recipientNickname: displayName,
					tournamentName: displayName,
					roundNumber: z.number().int().positive(),
					roundName: z.string().trim().min(1).max(100),
					opponentNickname: displayName,
					checkinDeadline: z.string().datetime(),
					matchLobbyUrl: httpsUrl,
				})
				.strict(),
		})
		.strict(),
	z
		.object({
			template: z.literal("tournament-winner-reward"),
			to: recipient,
			data: z
				.object({
					recipientNickname: displayName,
					tournamentName: displayName,
					placement: z.number().int().positive(),
					reward: z.string().trim().min(1).max(200),
				})
				.strict(),
		})
		.strict(),
]);

export type MailRequest = z.infer<typeof MailRequestSchema>;

export type RenderedEmail = {
	subject: string;
	text: string;
	html: string;
};

export type OutboundEmail = RenderedEmail & {
	to: string;
};
