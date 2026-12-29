import { env } from "../../config/env";

type AuthEmailUser = {
	email: string;
	name?: string | null;
};

type AuthEmailInput = {
	token: string;
	url: string;
	user: AuthEmailUser;
};

const escapeHtml = (value: string) =>
	value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");

const buildEmailHtml = (input: {
	buttonLabel: string;
	intro: string;
	title: string;
	url: string;
}) => {
	const safeUrl = escapeHtml(input.url);

	return `<!doctype html>
<html>
	<body style="margin:0;background:#0b1117;color:#e5edf5;font-family:Inter,Arial,sans-serif;">
		<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0b1117;padding:32px 16px;">
			<tr>
				<td align="center">
					<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;border:1px solid #263445;border-radius:12px;background:#101923;padding:28px;">
						<tr>
							<td>
								<div style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#89a4bc;">${escapeHtml(env.APP_NAME)}</div>
								<h1 style="margin:12px 0 10px;font-size:24px;line-height:1.25;color:#ffffff;">${escapeHtml(input.title)}</h1>
								<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#b8c7d6;">${escapeHtml(input.intro)}</p>
								<a href="${safeUrl}" style="display:inline-block;border-radius:8px;background:#f4c95d;color:#111827;padding:12px 18px;text-decoration:none;font-weight:700;">${escapeHtml(input.buttonLabel)}</a>
								<p style="margin:24px 0 0;font-size:12px;line-height:1.5;color:#7f93a8;">If the button does not work, copy and paste this link into your browser:</p>
								<p style="word-break:break-all;margin:8px 0 0;font-size:12px;line-height:1.5;color:#a9bdd1;">${safeUrl}</p>
							</td>
						</tr>
					</table>
				</td>
			</tr>
		</table>
	</body>
</html>`;
};

const sendEmail = async (input: {
	html: string;
	subject: string;
	text: string;
	to: string;
}) => {
	if (!env.RESEND_API_KEY) {
		throw new Error("RESEND_API_KEY is required to send auth emails");
	}

	const response = await fetch("https://api.resend.com/emails", {
		body: JSON.stringify({
			from: env.RESEND_FROM_EMAIL,
			html: input.html,
			subject: input.subject,
			text: input.text,
			to: input.to,
		}),
		headers: {
			Authorization: `Bearer ${env.RESEND_API_KEY}`,
			"Content-Type": "application/json",
		},
		method: "POST",
	});

	if (!response.ok) {
		const details = await response.text().catch(() => response.statusText);
		throw new Error(`Resend email failed: ${response.status} ${details}`);
	}
};

export const sendVerificationEmail = async (input: AuthEmailInput) => {
	await sendEmail({
		html: buildEmailHtml({
			buttonLabel: "Verify email",
			intro: "Confirm this email address to finish securing your player account.",
			title: "Verify your email",
			url: input.url,
		}),
		subject: `${env.APP_NAME} email verification`,
		text: `Verify your email: ${input.url}`,
		to: input.user.email,
	});
};

export const sendResetPasswordEmail = async (input: AuthEmailInput) => {
	await sendEmail({
		html: buildEmailHtml({
			buttonLabel: "Reset password",
			intro: "Use this link to set a new password. The link expires soon for your account security.",
			title: "Reset your password",
			url: input.url,
		}),
		subject: `${env.APP_NAME} password reset`,
		text: `Reset your password: ${input.url}`,
		to: input.user.email,
	});
};
