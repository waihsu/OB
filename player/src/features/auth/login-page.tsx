import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
	KeyRound,
	Loader2,
	LogIn,
	MailCheck,
	Send,
	UserRound,
} from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { queryClient } from "@/app/query-client";
import { authClient } from "@/entities/auth/auth-client";
import { queryKeys } from "@/shared/api/query-keys";
import { getAuthCallbackUrl, sendVerificationEmail } from "./auth-api";
import {
	AuthAlert,
	AuthCard,
	AuthField,
	AuthFooterLinks,
	AuthShell,
	AuthSubmitButton,
} from "./components/auth-shell";

export type LoginSearch = {
	redirect?: string;
};

const demoLoginEnabled = import.meta.env.VITE_ENABLE_DEMO_LOGIN === "true";
const demoPlayerCredentials =
	demoLoginEnabled &&
	import.meta.env.VITE_DEMO_PLAYER_EMAIL &&
	import.meta.env.VITE_DEMO_PLAYER_PASSWORD
		? {
				email: import.meta.env.VITE_DEMO_PLAYER_EMAIL,
				password: import.meta.env.VITE_DEMO_PLAYER_PASSWORD,
		}
		: null;
const googleLoginEnabled = import.meta.env.VITE_ENABLE_GOOGLE_LOGIN === "true";

export function LoginPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/login" }) as LoginSearch;
	const session = authClient.useSession();
	const { showToast } = useToast();
	const { t } = useTranslation();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
	const [demoFilled, setDemoFilled] = useState(false);
	const [isGoogleSubmitting, setGoogleSubmitting] = useState(false);
	const [isSendingVerification, setSendingVerification] = useState(false);
	const [isSignedIn, setSignedIn] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const useDemoAccount = () => {
		if (!demoPlayerCredentials) {
			return;
		}

		setEmail(demoPlayerCredentials.email);
		setPassword(demoPlayerCredentials.password);
		setError(null);
		setVerificationEmail(null);
		setDemoFilled(true);
		window.setTimeout(() => setDemoFilled(false), 1600);
	};

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setVerificationEmail(null);
		setSubmitting(true);
		const trimmedEmail = email.trim();

		const result = await authClient.signIn.email({
			email: trimmedEmail,
			password,
		});

		setSubmitting(false);

		if (result.error) {
			const message = result.error.message ?? t("auth.login.signInFailed");

			if (
				result.error.code === "EMAIL_NOT_VERIFIED" ||
				message.toLowerCase().includes("email not verified")
			) {
				setVerificationEmail(trimmedEmail);
				showToast({
					message: t("auth.login.toastEmailVerification"),
					title: t("auth.login.emailVerificationRequired"),
					tone: "info",
				});
				return;
			}

			setError(message);
			showToast({
				message,
				title: t("auth.login.signInFailed"),
				tone: "error",
			});
			return;
		}

		await session.refetch();
		await queryClient.invalidateQueries({ queryKey: queryKeys.me() });
		setSignedIn(true);
		showToast({
			message: t("auth.login.toastSignedInMessage"),
			title: t("auth.login.toastSignedInTitle"),
			tone: "success",
		});
		await navigate({ replace: true, to: search.redirect ?? "/" });
	};

	const signInWithGoogle = async () => {
		setError(null);
		setVerificationEmail(null);
		setGoogleSubmitting(true);

		const result = await authClient.signIn.social({
			callbackURL: getAuthCallbackUrl(search.redirect),
			provider: "google",
		});

		if (result.error) {
			const message = result.error.message ?? t("auth.login.googleFailed");
			setGoogleSubmitting(false);
			setError(message);
			showToast({
				message,
				title: t("auth.login.googleFailed"),
				tone: "error",
			});
		}
	};

	const resendVerification = async () => {
		if (!verificationEmail) {
			return;
		}

		setSendingVerification(true);

		try {
			await sendVerificationEmail(verificationEmail);
			showToast({
				message: t("auth.verify.toastSentMessage"),
				title: t("auth.verify.toastSentTitle"),
				tone: "success",
			});
		} catch (caught) {
			const message =
				caught instanceof Error
					? caught.message
					: t("auth.verify.sendError");
			setError(message);
			showToast({
				message,
				title: t("auth.verify.sendFailed"),
				tone: "error",
			});
		} finally {
			setSendingVerification(false);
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
			description={t("auth.login.hero")}
			eyebrow={t("auth.login.playerDesk")}
			metrics={[
				{ label: t("auth.metrics.liveDraws"), value: "00-99 / 000-999" },
				{ label: t("auth.metrics.wallet"), value: t("auth.metrics.walletRealtime") },
				{ label: t("auth.metrics.history"), value: t("auth.metrics.myBets") },
			]}
		>
					<form
						autoComplete="off"
						onSubmit={submit}
					>
						<AuthCard
							description={t("auth.login.description")}
							title={t("auth.login.title")}
						>

						{error ? (
							<AuthAlert>{error}</AuthAlert>
						) : null}

						{verificationEmail ? (
							<div className="space-y-3 rounded-lg border border-sky-300/25 bg-sky-300/10 p-3 text-sm text-sky-100">
								<div className="flex items-start gap-2">
									<MailCheck className="mt-0.5 size-4 shrink-0" />
									<div>
										<div className="font-medium">
											{t("auth.login.emailVerificationRequired")}
										</div>
										<div className="mt-1 text-sky-100/78">
											{t("auth.login.verificationInbox", {
												email: verificationEmail,
											})}
										</div>
									</div>
								</div>
								<Button
									className="w-full"
									disabled={isSendingVerification}
									onClick={() => void resendVerification()}
									type="button"
									variant="outline"
								>
									{isSendingVerification ? (
										<Loader2 className="size-4 animate-spin" />
									) : (
										<Send className="size-4" />
									)}
									<span>{t("actions.resendVerification")}</span>
								</Button>
							</div>
						) : null}

						{demoPlayerCredentials ? (
							<div className="space-y-3 rounded-lg border border-emerald-300/25 bg-emerald-300/10 p-3 text-sm">
								<div className="flex items-center justify-between gap-3">
									<div className="font-medium text-emerald-100">
										{t("auth.login.demoPlayer")}
									</div>
									<div className="flex items-center gap-2">
										<AnimatePresence>
											{demoFilled ? (
												<motion.span
													animate={{ opacity: 1, scale: 1, y: 0 }}
													className="rounded-full border border-emerald-300/25 bg-emerald-300/15 px-2 py-1 text-xs font-semibold text-emerald-100"
													exit={{ opacity: 0, scale: 0.9, y: -4 }}
													initial={{ opacity: 0, scale: 0.9, y: 4 }}
												>
													{t("auth.login.demoFilled")}
												</motion.span>
											) : null}
										</AnimatePresence>
										<Button
											className="h-8 px-3 text-xs"
											onClick={useDemoAccount}
											type="button"
											variant="outline"
										>
											<UserRound className="size-3.5" />
											<span>{t("actions.useDemo")}</span>
										</Button>
									</div>
								</div>
								<div className="grid gap-2 text-emerald-100/85">
									<div className="flex min-w-0 items-center gap-2">
										<MailCheck className="size-4 shrink-0" />
										<span className="truncate">
											{demoPlayerCredentials.email}
										</span>
									</div>
									<div className="flex min-w-0 items-center gap-2">
										<KeyRound className="size-4 shrink-0" />
										<span className="truncate">
											{demoPlayerCredentials.password}
										</span>
									</div>
								</div>
							</div>
						) : null}

						{googleLoginEnabled ? (
							<>
								<Button
									className="w-full"
									disabled={isGoogleSubmitting || isSubmitting}
									onClick={() => void signInWithGoogle()}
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

						<AuthField label={t("fields.email")}>
							<input
								autoComplete="off"
								className="input-premium"
								name="ob-player-login-email"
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
								name="ob-player-login-passcode"
								onChange={(event) => setPassword(event.target.value)}
								required
								value={password}
							/>
						</AuthField>

						<AuthSubmitButton
							className="w-full"
							disabled={isSubmitting || isSignedIn}
							icon={LogIn}
							isLoading={isSubmitting}
							isSuccess={isSignedIn}
							type="submit"
						>
							{isSignedIn ? t("actions.signedIn") : t("actions.signIn")}
						</AuthSubmitButton>

						<div className="text-center text-sm text-muted-foreground">
							<Link
								className="font-medium text-foreground underline"
								to="/forgot-password"
							>
								{t("auth.login.forgotPassword")}
							</Link>
						</div>

						<div className="text-center text-sm text-muted-foreground">
							{t("auth.login.createAccountPrompt")}{" "}
							<Link
								className="font-medium text-foreground underline"
								search={{ redirect: search.redirect }}
								to="/signup"
							>
								{t("auth.login.signUp")}
							</Link>
						</div>

						<AuthFooterLinks />
						</AuthCard>
					</form>
		</AuthShell>
	);
}
