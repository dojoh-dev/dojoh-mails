import type { MailRequest, RenderedEmail } from "./contracts";

const assetBase =
	"https://raw.githubusercontent.com/dojoh-dev/dojoh-mails/def8437324efa698c095d34233aa8b6cc2c6319c/assets";
const officialDiscordUrl = "https://discord.gg/6H8kbgssBw";

const sharedStyles = `
      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
        font-family: "Public Sans", system-ui, sans-serif;
      }

      html,
      body {
        width: 100%;
        height: 100%;
      }

      body {
        background-color: #000000;
      }

      #root {
        width: 100%;
        min-height: 100%;
        background-color: #000000;
        color: #c1c1c1;
      }

      img {
        display: block;
        border: 0;
        outline: none;
        text-decoration: none;
      }

      .container {
        width: 100%;
        max-width: 600px;
      }

      .banner {
        width: 100%;
        max-width: 600px;
        height: 250px;
        border-radius: 18px;
        background-image: url(${assetBase}/banner.png);
        background-size: cover;
        background-position: center;
        background-repeat: no-repeat;
      }

      .heading {
        font-weight: 100;
        text-transform: uppercase;
        padding-top: 16px;
        color: #e5e5e5;
      }

      .bit8-font {
        font-family: "Bitcount Single", "Courier New", monospace;
        text-transform: uppercase;
        font-weight: 400;
      }

      .public-sans-font {
        font-family: "Public Sans", Arial, Helvetica, sans-serif;
        font-optical-sizing: auto;
        font-weight: 400;
        font-style: normal;
      }

      .separator-x,
      .wider-separator-x {
        width: 100%;
        max-width: 600px;
        height: auto;
      }

      .separator-x {
        margin-top: 16px;
        margin-bottom: 16px;
      }

      .wider-separator-x {
        margin-top: 48px;
        margin-bottom: 48px;
      }

      .title {
        margin: 0 0 24px;
        font-size: 28px;
      }

      .subtitle {
        margin: 32px 0 16px;
        font-size: 20px;
      }

      .text {
        margin: 0 0 16px;
        font-size: 16px;
        line-height: 1.7;
      }

      .steps {
        margin: 0 0 24px 20px;
        padding: 0;
        line-height: 1.8;
      }

      .cta {
        margin-top: 32px;
        font-size: 20px;
        font-weight: 700;
      }

      .button {
        display: inline-block;
        padding: 12px 18px;
        border-radius: 18px;
        background-color: #9955ff;
        color: #000000 !important;
        font-size: 14px;
        font-weight: 700;
        text-decoration: none;
      }

      .button-row {
        margin: 24px 0;
      }

      .code {
        display: inline-block;
        padding: 8px 14px;
        border: 1px solid #9955ff;
        border-radius: 18px;
        background-color: #111111;
        color: #ffffff;
        font-family: "Bitcount Single", "Courier New", monospace;
        font-size: 20px;
      }

      .footer {
        margin-top: 32px;
        font-size: 16px;
        line-height: 1.7;
      }

      .link {
        color: #9955ff;
        text-decoration: none;
      }

      .link:hover {
        text-decoration: underline;
      }

      .bold {
        font-weight: 700;
      }

      .dojoh-logo {
        margin-top: 20px;
        margin-bottom: 6px;
      }

      .content-cell {
        padding-left: 24px;
        padding-right: 24px;
      }

      .footer-text {
        font-size: 12px;
        line-height: 1.5;
        color: #888888;
        width: 100%;
        max-width: 600px;
        margin-top: 16px;
        margin-bottom: 8px;
      }

      .footer-link {
        font-size: 12px;
        line-height: 1.5;
        color: #9955ff;
      }

      @media only screen and (max-width: 600px) {
        #root,
        .container,
        .separator-x,
        .wider-separator-x,
        .dojoh-logo,
        .footer-text,
        .footer-link {
          width: 100%;
        }

        .content-cell {
          padding-left: 16px;
          padding-right: 16px;
        }
      }
`;

function escapeHtml(value: string) {
	return value.replace(/[&<>"']/g, (character) => {
		const entities: Record<string, string> = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			'"': "&quot;",
			"'": "&#39;",
		};
		return entities[character] ?? character;
	});
}

function formatEmailTime(value: string) {
	return new Intl.DateTimeFormat("en-US", {
		weekday: "long",
		year: "numeric",
		month: "long",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
		timeZone: "UTC",
		timeZoneName: "short",
	}).format(new Date(value));
}

function button(url: string, label: string) {
	return `<p class="button-row"><a class="button" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a></p>`;
}

function layout(heading: string, content: string) {
	const socialLinks = [
		["github.svg", "GitHub", "https://github.com/dojoh-dev"],
		["patreon.svg", "Patreon", "https://www.patreon.com/cw/dojoh_dev"],
		["instagram.svg", "Instagram", "https://www.instagram.com/dojoh.dev/"],
		["youtube.svg", "YouTube", "https://www.youtube.com/@dojoh_dev"],
		["linkedin.svg", "LinkedIn", "https://www.linkedin.com/company/dojoh-dev"],
	]
		.map(
			([image, label, href]) =>
				`<td align="center"><a href="${href}"><img src="${assetBase}/${image}" alt="${label}" /></a></td>`,
		)
		.join("");

	return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(heading)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bitcount+Single:slnt,CRSV,ELSH,ELXP@-8..0,0..1,0..100,0..100&display=swap" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Public+Sans:ital,wght@0,100..900;1,100..900&display=swap" rel="stylesheet" />
    <link href="https://fonts.googleapis.com/css2?family=Trocchi&display=swap" rel="stylesheet" />
    <style>${sharedStyles}</style>
  </head>
  <body>
    <div id="root">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#000000;">
        <tr>
          <td align="center" valign="top" style="padding:20px 12px 32px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" class="container" align="center" style="max-width:600px;">
              <tr><td><div class="banner"></div></td></tr>
              <tr><td align="center"><h1 class="heading bit8-font">${escapeHtml(heading)}</h1></td></tr>
              <tr><td align="center"><img class="separator-x" src="https://www.dojoh.dev/vectors/curlyline.svg" alt="" /></td></tr>
              <tr><td align="left" class="paragraph public-sans-font content-cell">${content}</td></tr>
              <tr><td align="center"><img class="wider-separator-x" src="https://www.dojoh.dev/vectors/curlyline.svg" alt="" /></td></tr>
              <tr>
                <td>
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
                    <tr>${socialLinks}</tr>
                  </table>
                </td>
              </tr>
              <tr>
                <td align="center"><img class="dojoh-logo" src="${assetBase}/imagotype.png" alt="Dojoh.dev" width="150" height="auto" /></td>
              </tr>
              <tr>
                <td align="center" class="footer public-sans-font">
                  <p class="footer-text">© ${new Date().getUTCFullYear()} Dojoh.dev. All rights reserved. Dojoh.dev and its respective logos are trademarks of Dojoh.dev. All other trademarks are the property of their respective owners.</p>
                  <p class="footer-text">Dojoh.dev is a remote-first team based in Argentina.</p>
                  <a class="footer-link" href="https://dojoh.dev">dojoh.dev</a>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </div>
  </body>
</html>`;
}

function verificationEmail(request: Extract<MailRequest, { template: "account-verification" }>): RenderedEmail {
	const nickname = escapeHtml(request.data.nickname);
	const code = escapeHtml(request.data.code);
	const verificationUrl = new URL("https://dojoh.dev/verify-email");
	verificationUrl.searchParams.set("userId", String(request.data.userId));

	return {
		subject: "Your dojoh.dev verification code",
		text: `dojoh.dev / ACCOUNT VERIFICATION

Verify your email

Hi ${request.data.nickname},

Verify your email address to receive upcoming event notifications and unlock tournament access.

Your six-digit verification code is: ${request.data.code}

Verify your email: ${verificationUrl.toString()}

The code expires in 10 minutes. If you did not create this account, you can ignore this message.`,
		html: layout(
			"ACCOUNT VERIFICATION",
			`<h2 class="title">Verify your email</h2>
<p class="text">Hi ${nickname},</p>
<p class="text">Verify your email address to receive upcoming event notifications and unlock tournament access.</p>
<p class="text">Your six-digit verification code is:</p>
<p class="cta"><span class="code">${code}</span></p>
${button(verificationUrl.toString(), "VERIFY EMAIL")}
<h3 class="subtitle">How to verify</h3>
<ol class="steps">
  <li>Select the <span class="bold">VERIFY EMAIL</span> button above.</li>
  <li>Enter the six-digit code on the verification page.</li>
</ol>
<p class="text">The code expires in 10 minutes. If you did not create this account, you can ignore this message.</p>`,
		),
	};
}

function matchupEmail(request: Extract<MailRequest, { template: "tournament-matchup" }>): RenderedEmail {
	const { data } = request;
	const lobbyUrl = escapeHtml(data.matchLobbyUrl);
	const avatar = data.opponentAvatarUrl
		? `<td width="52" style="padding-right:12px;"><img src="${escapeHtml(data.opponentAvatarUrl)}" width="40" height="40" alt="${escapeHtml(data.opponentNickname)}" style="display:block;width:40px;height:40px;border:1px solid #333333;border-radius:50%;object-fit:cover;" /></td>`
		: "";

	return {
		subject: `Your ${data.tournamentName} matchup is ready`,
		text: `dojoh.dev / TOURNAMENT MATCHUP

Your next opponent is set

Hi ${data.recipientNickname},

Your next opponent in ${data.tournamentName} has been assigned.

Round ${data.roundNumber}: ${data.roundName}
Opponent: ${data.opponentNickname}
Scheduled match: ${formatEmailTime(data.scheduledMatchTime)}
Check-in deadline: ${formatEmailTime(data.checkinDeadline)}

Open your match lobby: ${data.matchLobbyUrl}`,
		html: layout(
			"TOURNAMENT MATCHUP",
			`<h2 class="title">Your next opponent is set</h2>
<p class="text">Hi ${escapeHtml(data.recipientNickname)},</p>
<p class="text">Your next opponent in <span class="bold">${escapeHtml(data.tournamentName)}</span> has been assigned.</p>
<p class="text">Round ${data.roundNumber}: <span class="bold">${escapeHtml(data.roundName)}</span></p>
<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 16px;">
  <tr>${avatar}<td class="text"><span class="bold">${escapeHtml(data.opponentNickname)}</span></td></tr>
</table>
<p class="text">Scheduled match: <span class="bold">${escapeHtml(formatEmailTime(data.scheduledMatchTime))}</span></p>
<p class="text">Check-in deadline: <span class="bold">${escapeHtml(formatEmailTime(data.checkinDeadline))}</span></p>
${button(lobbyUrl, "OPEN MATCH LOBBY")}`,
		),
	};
}

function checkInEmail(request: Extract<MailRequest, { template: "tournament-check-in-reminder" }>): RenderedEmail {
	const { data } = request;
	const deadline = formatEmailTime(data.checkinDeadline);

	return {
		subject: "10 minutes to check in for your tournament match",
		text: `dojoh.dev / CHECK-IN REMINDER

10 minutes remain to check in

Hi ${data.recipientNickname},

Your match against ${data.opponentNickname} in ${data.tournamentName} is approaching.
Round ${data.roundNumber}: ${data.roundName}
Check in by ${deadline} to avoid a forfeit or coin-flip resolution.

Check in now: ${data.matchLobbyUrl}`,
		html: layout(
			"CHECK-IN REMINDER",
			`<h2 class="title">10 minutes to check in</h2>
<p class="text">Hi ${escapeHtml(data.recipientNickname)},</p>
<p class="text">Your match against <span class="bold">${escapeHtml(data.opponentNickname)}</span> in <span class="bold">${escapeHtml(data.tournamentName)}</span> is approaching.</p>
<p class="text">Round ${data.roundNumber}: <span class="bold">${escapeHtml(data.roundName)}</span></p>
<p class="text"><span class="bold">10 minutes remain.</span> Check in by ${escapeHtml(deadline)} to avoid a forfeit or coin-flip resolution.</p>
${button(data.matchLobbyUrl, "CHECK IN NOW")}`,
		),
	};
}

function winnerEmail(request: Extract<MailRequest, { template: "tournament-winner-reward" }>): RenderedEmail {
	const { data } = request;

	return {
		subject: `Your ${data.tournamentName} tournament reward`,
		text: `dojoh.dev / TOURNAMENT REWARD

Congratulations, ${data.recipientNickname}!

You earned ${data.placement}${placementSuffix(data.placement)} place in ${data.tournamentName}. Your reward is ${data.reward}.

If you have not received your reward yet, or if additional payout details are required, contact the dojoh.dev staff in our official Discord to confirm your reward.

Contact staff on Discord: ${officialDiscordUrl}`,
		html: layout(
			"TOURNAMENT REWARD",
			`<h2 class="title">Congratulations, ${escapeHtml(data.recipientNickname)}!</h2>
<p class="text">You earned <span class="bold">${data.placement}${placementSuffix(data.placement)} place</span> in <span class="bold">${escapeHtml(data.tournamentName)}</span>.</p>
<p class="text">Your reward: <span class="bold">${escapeHtml(data.reward)}</span></p>
<p class="text">If you have not received your reward yet, or if additional payout details are required, contact the dojoh.dev staff in our official Discord to confirm your reward.</p>
${button(officialDiscordUrl, "CONTACT STAFF ON DISCORD")}`,
		),
	};
}

function placementSuffix(placement: number) {
	if (placement % 100 >= 11 && placement % 100 <= 13) return "th";
	switch (placement % 10) {
		case 1:
			return "st";
		case 2:
			return "nd";
		case 3:
			return "rd";
		default:
			return "th";
	}
}

export function renderEmail(request: MailRequest): RenderedEmail {
	switch (request.template) {
		case "account-verification":
			return verificationEmail(request);
		case "tournament-matchup":
			return matchupEmail(request);
		case "tournament-check-in-reminder":
			return checkInEmail(request);
		case "tournament-winner-reward":
			return winnerEmail(request);
	}
}
