import { Link } from "@tanstack/react-router";
import { Mail } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/toast-context";
import { requestPasswordReset } from "./auth-api";
import {
	AuthAlert,
	AuthCard,
	AuthField,
	AuthFooterLinks,
	AuthShell,
	AuthSubmitButton,
} from "./components/auth-shell";

export function ForgotPasswordPage() {
	const { showToast } = useToast();
	const { t } = useTranslation();
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitted, setSubmitted] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			await requestPasswordReset(email.trim());
			setSubmitted(true);
			showToast({
				message: t("auth.forgot.toastSuccessMessage"),
				title: t("auth.forgot.toastSuccessTitle"),
				tone: "success",
			});
		} catch (caught) {
			const message =
				caught instanceof Error
					? caught.message
					: t("auth.forgot.resetEmailFailed");
			setError(message);
			showToast({
				message,
				title: t("auth.forgot.resetFailed"),
				tone: "error",
			});
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<AuthShell
			description={t("auth.forgot.hero")}
			eyebrow={t("auth.accountRecovery")}
			metrics={[
				{
					label: t("auth.forgot.resetWindow"),
					value: t("auth.forgot.resetWindowValue"),
				},
			]}
		>
					<form onSubmit={submit}>
						<AuthCard
							description={t("auth.forgot.description")}
							title={t("auth.forgot.title")}
						>

						{error ? (
							<AuthAlert>{error}</AuthAlert>
						) : null}

						{isSubmitted ? (
							<AuthAlert tone="success">{t("auth.forgot.success")}</AuthAlert>
						) : null}

						<AuthField label={t("fields.email")}>
							<input
								autoComplete="email"
								className="input-premium"
								onChange={(event) => setEmail(event.target.value)}
								required
								type="email"
								value={email}
							/>
						</AuthField>

						<AuthSubmitButton
							className="w-full"
							disabled={isSubmitting}
							icon={Mail}
							isLoading={isSubmitting}
							isSuccess={isSubmitted}
							type="submit"
						>
							{isSubmitted ? t("actions.sent") : t("actions.sendResetLink")}
						</AuthSubmitButton>

						<div className="text-center text-sm text-muted-foreground">
							<Link
								className="font-medium text-foreground underline"
								search={{ redirect: undefined }}
								to="/login"
							>
								{t("actions.backToSignIn")}
							</Link>
						</div>
						<AuthFooterLinks />
						</AuthCard>
					</form>
		</AuthShell>
	);
}
