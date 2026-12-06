import nodemailer from "nodemailer";
import { z } from "zod";

import type { OutboundEmail } from "./contracts";

export type DeliverEmail = (email: OutboundEmail) => Promise<void>;

type MailProviderConfig = {
	host: string;
	port: number;
	username: string;
	password: string;
	from: string;
};

function requiredValue(
	environment: Record<string, string | undefined>,
	name: string,
) {
	const value = environment[name]?.trim();
	if (!value) {
		throw new Error(`${name} must be configured.`);
	}
	return value;
}

export function getMailProviderConfig(
	environment: Record<string, string | undefined>,
): MailProviderConfig {
	const host = requiredValue(environment, "MAILS_SMTP_HOST");
	const port = Number(environment.MAILS_SMTP_PORT ?? "465");
	if (!Number.isInteger(port) || port < 1 || port > 65_535) {
		throw new Error("MAILS_SMTP_PORT must be a valid TCP port.");
	}

	const username = requiredValue(environment, "MAILS_SMTP_USER");
	const password = requiredValue(environment, "MAILS_SMTP_PASSWORD").replace(
		/\s/g,
		"",
	);
	const from = requiredValue(environment, "MAILS_FROM_EMAIL");
	if (!z.string().email().safeParse(from).success) {
		throw new Error("MAILS_FROM_EMAIL must be a valid email address.");
	}

	return { host, port, username, password, from };
}

export function createMailProvider(
	environment: Record<string, string | undefined>,
): DeliverEmail {
	const config = getMailProviderConfig(environment);
	const transporter = nodemailer.createTransport({
		host: config.host,
		port: config.port,
		secure: config.port === 465,
		auth: { user: config.username, pass: config.password },
	});

	return async ({ to, subject, text, html }) => {
		await transporter.sendMail({
			from: `dojoh.dev <${config.from}>`,
			to,
			subject,
			text,
			html,
		});
	};
}
