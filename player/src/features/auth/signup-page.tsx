import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Loader2, UserPlus } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { queryClient } from "@/app/query-client";
import { authClient } from "@/entities/auth/auth-client";
import { queryKeys } from "@/shared/api/query-keys";
import {
	getAuthCallbackUrl,
	getEmailVerificationCallbackUrl,
	signUpWithEmail,
} from "./auth-api";
import {
	AuthAlert,
	AuthCard,
	AuthField,
	AuthFooterLinks,
	AuthShell,
	AuthSubmitButton,
	PasswordRequirementList,
} from "./components/auth-shell";

type SignupSearch = {
	redirect?: string;
};

const googleLoginEnabled = import.meta.env.VITE_ENABLE_GOOGLE_LOGIN === "true";

export function SignupPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/signup" }) as SignupSearch;
	const session = authClient.useSession();
	const { showToast } = useToast();
	const { t } = useTranslation();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [acceptTerms, setAcceptTerms] = useState(false);
	const [confirmAge, setConfirmAge] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [isGoogleSubmitting, setGoogleSubmitting] = useState(false);
	const [isSubmitted, setSubmitted] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);

		if (!confirmAge || !acceptTerms) {
			const message =
				t("auth.signup.confirmationRequired");
			setError(message);
			showToast({
				message,
				title: t("auth.signup.confirmationTitle"),
				tone: "error",
			});
			return;
		}

		setSubmitting(true);

		try {
			await signUpWithEmail({
				acceptTerms,
				callbackURL: getEmailVerificationCallbackUrl(),
				confirmAge,
				email: email.trim(),
				name: name.trim(),
				password,
			});
		} catch (caught) {
			const message =
				caught instanceof Error ? caught.message : t("auth.signup.signUpError");
			setSubmitting(false);
			setError(message);
			showToast({
				message,
				title: t("auth.signup.signUpFailed"),
				tone: "error",
			});
			return;
		}

		setSubmitting(false);
		setSubmitted(true);
		await session.refetch();
		await queryClient.invalidateQueries({ queryKey: queryKeys.me() });
		showToast({
			message: t("auth.signup.toastSuccessMessage"),
			title: t("auth.signup.toastSuccessTitle"),
			tone: "success",
		});
		await navigate({
			replace: true,
			search: {
				email: email.trim(),
				error: undefined,
				redirect: search.redirect,
				status: undefined,
			},
			to: "/verify-email",
		});
	};

	const signUpWithGoogle = async () => {
		setError(null);

		if (!confirmAge || !acceptTerms) {
			const message =
				t("auth.signup.confirmationRequired");
			setError(message);
			showToast({
				message,
				title: t("auth.signup.confirmationTitle"),
				tone: "error",
			});
			return;
		}

		setGoogleSubmitting(true);

		const result = await authClient.signIn.social({
			callbackURL: getAuthCallbackUrl(search.redirect),
			provider: "google",
		});

		if (result.error) {
			const message = result.error.message ?? t("auth.signup.googleFailed");
			setGoogleSubmitting(false);
			setError(message);
			showToast({
				message,
				title: t("auth.signup.googleFailed"),
				tone: "error",
			});
		}
	};

	if (session.isPending) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("auth.checkingSession")}</span>
				</div>
			</div>
		);
	}

	if (session.data?.user && !session.data.user.emailVerified) {
		return (
			<Navigate
				search={{
					email: session.data.user.email,
					error: undefined,
					redirect: search.redirect,
					status: undefined,
				}}
				to="/verify-email"
			/>
		);
	}

	if (session.data?.user) {
		return <Navigate to={search.redirect ?? "/"} />;
	}

	return (
		<AuthShell
			description={t("auth.signup.hero")}
		>
			<form className="w-full max-w-[27rem]" onSubmit={submit}>
				<AuthCard
					description={t("auth.signup.description")}
					title={t("auth.signup.title")}
				>
					{error ? <AuthAlert>{error}</AuthAlert> : null}

						{googleLoginEnabled ? (
							<>
								<Button
									className="w-full"
									disabled={isGoogleSubmitting || isSubmitting}
									onClick={() => void signUpWithGoogle()}
									type="button"
									variant="outline"
								>
									{isGoogleSubmitting ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<span className="font-semibold">G</span>
									)}
									<span>{t("actions.continueWithGoogle")}</span>
								</Button>

								<div className="flex items-center gap-3 text-xs text-muted-foreground">
									<div className="h-px flex-1 bg-border" />
									<span>{t("auth.login.or")}</span>
									<div className="h-px flex-1 bg-border" />
								</div>
							</>
						) : null}

						<AuthField label={t("fields.name")}>
							<input
								autoComplete="name"
								className="input-premium"
								onChange={(event) => setName(event.target.value)}
								required
								value={name}
							/>
						</AuthField>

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

						<AuthField label={t("fields.password")}>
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

						<div className="auth-consent-card space-y-3 text-sm">
							<label className="auth-consent-row flex items-start gap-3">
								<input
									checked={confirmAge}
									className="mt-1 accent-primary"
									onChange={(event) => setConfirmAge(event.target.checked)}
									type="checkbox"
								/>
								<span className="leading-5 text-muted-foreground">
									{t("auth.signup.ageConfirm")}
								</span>
							</label>
							<label className="auth-consent-row flex items-start gap-3">
								<input
									checked={acceptTerms}
									className="mt-1 accent-primary"
									onChange={(event) => setAcceptTerms(event.target.checked)}
									type="checkbox"
								/>
								<span className="leading-5 text-muted-foreground">
									{t("auth.signup.termsAccept")}{" "}
									<Link className="font-medium text-foreground underline" to="/terms">
										{t("auth.footer.terms")}
									</Link>{" "}
									{t("auth.signup.termsAnd")}{" "}
									<Link
										className="font-medium text-foreground underline"
										to="/privacy"
									>
										{t("auth.signup.termsPrivacyPolicy")}
									</Link>
									.
								</span>
							</label>
						</div>

						<AuthSubmitButton
							className="w-full"
							disabled={isSubmitting || isSubmitted}
							icon={UserPlus}
							isLoading={isSubmitting}
							isSuccess={isSubmitted}
							type="submit"
						>
							{isSubmitted ? t("actions.created") : t("actions.createAccount")}
						</AuthSubmitButton>

						<div className="text-center text-sm text-muted-foreground">
							{t("auth.signup.alreadyHaveAccount")}{" "}
							<Link
								className="font-medium text-foreground underline"
								search={{ redirect: search.redirect }}
								to="/login"
							>
								{t("actions.signIn")}
							</Link>
						</div>
					<AuthFooterLinks />
				</AuthCard>
			</form>
		</AuthShell>
	);
}
