import nodemailer from "nodemailer";

// Server-only — guarded by the SMTP_PASS no-restricted-syntax ESLint rule,
// referenceable only from here and cron routes. The transport is built once
// at module load and reused across invocations.
const transport = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendEmail(to: string, subject: string, html: string) {
  return transport.sendMail({
    from: process.env.ALERT_FROM_EMAIL,
    to,
    subject,
    html,
  });
}
