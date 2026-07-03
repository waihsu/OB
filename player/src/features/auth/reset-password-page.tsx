import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { LockKeyhole } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { resetPassword } from "./auth-api";
import {
	AuthAlert,
	AuthCard,
	AuthField,
	AuthFooterLinks,
	AuthShell,
	AuthSubmitButton,
	PasswordRequirementList,
} from "./components/auth-shell";

export type ResetPasswordSearch = {
	error?: string;
	token?: string;
};

export function ResetPasswordPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/reset-password" }) as ResetPasswordSearch;
	const { showToast } = useToast();
	const { t } = useTranslation();
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState<string | null>(
		search.error ? t("auth.reset.invalidLink") : null,
	);
	const [isSubmitted, setSubmitted] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);

		if (!search.token) {
			setError(t("auth.reset.missingToken"));
			return;
		}

		if (password !== confirmPassword) {
			setError(t("auth.reset.passwordMismatch"));
			return;
		}

		setSubmitting(true);

		try {
			await resetPassword({
				newPassword: password,
				token: search.token,
			});
			setSubmitted(true);
			showToast({
				message: t("auth.reset.toastSuccessMessage"),
				title: t("auth.reset.toastSuccessTitle"),
				tone: "success",
			});
			window.setTimeout(() => {
				void navigate({
					replace: true,
					search: { redirect: undefined },
					to: "/login",
				});
			}, 900);
		} catch (caught) {
			const message =
				caught instanceof Error ? caught.message : t("auth.reset.resetError");
			setError(message);
			showToast({
				message,
				title: t("auth.reset.resetFailed"),
				tone: "error",
			});
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<AuthShell
			description={t("auth.reset.hero")}
			eyebrow={t("auth.accountRecovery")}
			metrics={[
				{
					label: t("auth.reset.sessionPolicy"),
					value: t("auth.reset.sessionPolicyValue"),
				},
			]}
		>
					<form onSubmit={submit}>
						<AuthCard
							description={t("auth.reset.description")}
							title={t("auth.reset.title")}
						>

						{error ? (
							<AuthAlert>{error}</AuthAlert>
						) : null}

						{isSubmitted ? (
							<AuthAlert tone="success">{t("auth.reset.success")}</AuthAlert>
						) : null}

						<AuthField label={t("fields.newPassword")}>
							<PasswordInput
								autoComplete="new-password"
								className="input-premium"
								minLength={8}
								onChange={(event) => setPassword(event.target.value)}
								required
								value={password}
							/>
						</AuthField>
						<PasswordRequirementList password={password} />

						<AuthField label={t("fields.confirmPassword")}>
							<PasswordInput
								autoComplete="new-password"
								className="input-premium"
								minLength={8}
								onChange={(event) => setConfirmPassword(event.target.value)}
								required
								value={confirmPassword}
							/>
						</AuthField>

						<AuthSubmitButton
							className="w-full"
							disabled={isSubmitting || isSubmitted || !search.token}
							icon={LockKeyhole}
							isLoading={isSubmitting}
							isSuccess={isSubmitted}
							type="submit"
						>
							{isSubmitted ? t("actions.updated") : t("actions.updatePassword")}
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
