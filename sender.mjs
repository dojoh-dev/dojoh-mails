import nodemailer from "nodemailer";
import fs from "node:fs/promises";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.APP_USER,
    pass: process.env.APP_PASS,
  },
});

/** @type {(num: number) => Promise<string>} */
const getHtmlTemplate = async (num) => {
	try {
		const templateName = `templates/v${num}.html`;
		const htmlTemplate = await fs.readFile(templateName, "utf-8");
		return htmlTemplate;
	} catch (error) {
		console.error("Error reading HTML template:", error);
		throw error;
	}
}

await transporter.sendMail({
  from: '"Simon" <simonvillafanee@gmail.com>',
  to: "villagomezeduardo26@gmail.com",
  subject: "HTML Template from Node.js",
  html: await getHtmlTemplate('001'), // Use the first template
});

console.log("Email sent!");