import { useNavigate, useSearch } from "@tanstack/react-router";
import { motion, useReducedMotion } from "framer-motion";
import { useTranslation } from "react-i18next";
import {
	CheckCircle2,
	Loader2,
	LogOut,
	MailCheck,
	Send,
} from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { queryClient } from "@/app/query-client";
import { authClient } from "@/entities/auth/auth-client";
import { queryKeys } from "@/shared/api/query-keys";
import { sendVerificationEmail } from "./auth-api";
import {
	AuthAlert,
	AuthCard,
	AuthField,
	AuthFooterLinks,
	AuthShell,
	AuthSubmitButton,
} from "./components/auth-shell";

export type VerifyEmailSearch = {
	email?: string;
	error?: string;
	redirect?: string;
	status?: string;
};

export function VerifyEmailPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/verify-email" }) as VerifyEmailSearch;
	const session = authClient.useSession();
	const refetchSession = session.refetch;
	const { showToast } = useToast();
	const { t } = useTranslation();
	const initialEmail = search.email ?? session.data?.user.email ?? "";
	const [email, setEmail] = useState(initialEmail);
	const [error, setError] = useState<string | null>(
		search.error ? t("auth.verify.invalidLink") : null,
	);
	const [isSending, setSending] = useState(false);
	const [isSigningOut, setSigningOut] = useState(false);
	const [hasSyncedVerification, setSyncedVerification] = useState(false);
	const isVerified = search.status === "success" || session.data?.user.emailVerified;
	const reduceMotion = useReducedMotion();
	const redirectTo = useMemo(
		() => (search.redirect?.startsWith("/") ? search.redirect : "/"),
		[search.redirect],
	);

	useEffect(() => {
		if (search.status !== "success" || hasSyncedVerification) {
			return;
		}

		setSyncedVerification(true);
		void refetchSession();
		void queryClient.invalidateQueries({ queryKey: queryKeys.me() });
	}, [hasSyncedVerification, refetchSession, search.status]);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		const trimmedEmail = email.trim();

		if (!trimmedEmail) {
			setError(t("auth.verify.emailRequired"));
			return;
		}

		setSending(true);

		try {
			await sendVerificationEmail(trimmedEmail);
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
			setSending(false);
		}
	};

	const signOutAndReturnToLogin = async () => {
		setSigningOut(true);
		await authClient.signOut();
		await refetchSession();
		queryClient.clear();
		await navigate({
			replace: true,
			search: { redirect: undefined },
			to: "/login",
		});
	};

	if (session.isPending) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("auth.checkingEmailStatus")}</span>
				</div>
			</div>
		);
	}

	return (
		<AuthShell
			description={t("auth.verify.hero")}
		>
					<form onSubmit={submit}>
						<AuthCard
							description={
								isVerified
									? t("auth.verify.descriptionComplete")
									: t("auth.verify.descriptionPending")
							}
							title={
								isVerified
									? t("auth.verify.titleComplete")
									: t("auth.verify.titlePending")
							}
						>

						{error ? (
							<AuthAlert>{error}</AuthAlert>
						) : null}

						{isVerified ? (
							<AuthAlert tone="success">{t("auth.verify.success")}</AuthAlert>
						) : (
							<div className="auth-info-card space-y-3 rounded-lg border p-3 text-sm">
								<div className="flex items-center gap-3">
									<div className="auth-envelope-pulse auth-info-icon flex size-10 shrink-0 items-center justify-center rounded-lg border">
										<MailCheck className="size-5" />
									</div>
									<div>
										<div className="auth-info-card-title font-medium">{t("auth.verify.waiting")}</div>
										<div className="auth-info-card-copy mt-1">
											{t("auth.verify.waitingDescription")}
										</div>
									</div>
								</div>
								<div className="auth-info-progress h-1 overflow-hidden rounded-full">
									<motion.div
										animate={reduceMotion ? { x: "0%" } : { x: ["-30%", "130%"] }}
										className="auth-info-progress-bar h-full w-1/3 rounded-full"
										transition={{
											duration: reduceMotion ? 0 : 1.8,
											ease: "easeInOut",
											repeat: reduceMotion ? 0 : Number.POSITIVE_INFINITY,
										}}
									/>
								</div>
							</div>
						)}

						{!isVerified ? (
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
						) : null}

						{isVerified ? (
							<Button
								className="w-full"
								onClick={() => void navigate({ replace: true, to: redirectTo })}
								type="button"
							>
								<CheckCircle2 className="size-4" />
								<span>{t("actions.continue")}</span>
							</Button>
						) : (
							<AuthSubmitButton
								className="w-full"
								disabled={isSending || !email.trim()}
								icon={Send}
								isLoading={isSending}
								type="submit"
							>
								{t("actions.resendVerification")}
							</AuthSubmitButton>
						)}

						<div className="text-center text-sm text-muted-foreground">
							<Button
								className="h-auto px-0 py-0 text-sm font-medium underline"
								disabled={isSigningOut}
								onClick={() => void signOutAndReturnToLogin()}
								type="button"
								variant="link"
							>
								{isSigningOut ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<LogOut className="size-4" />
								)}
								<span>{t("actions.backToSignIn")}</span>
							</Button>
						</div>
						<AuthFooterLinks />
						</AuthCard>
					</form>
		</AuthShell>
	);
}
