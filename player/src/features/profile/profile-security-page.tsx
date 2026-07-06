import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
	AlertTriangle,
	ArrowLeft,
	CheckCircle2,
	Clock3,
	KeyRound,
	Loader2,
	MailCheck,
	MonitorSmartphone,
	RefreshCcw,
	ShieldCheck,
} from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/toast-context";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";

const getErrorMessage = (error: unknown) =>
	error instanceof Error ? error.message : null;

const providerLabel = (provider: string, t: (key: string) => string) => {
	if (provider === "credential") {
		return t("profile.security.emailPassword");
	}

	return provider.charAt(0).toUpperCase() + provider.slice(1);
};

const formatDateTime = (value: string) =>
	new Intl.DateTimeFormat("en-US", {
		dateStyle: "medium",
		timeStyle: "short",
	}).format(new Date(value));

const formatDevice = (userAgent: string | null, t: (key: string) => string) => {
	if (!userAgent) {
		return t("profile.security.unknownDevice");
	}

	if (userAgent.includes("Mobile")) {
		return t("profile.security.mobileBrowser");
	}

	if (userAgent.includes("Windows")) {
		return t("profile.security.windowsBrowser");
	}

	if (userAgent.includes("Mac")) {
		return t("profile.security.macBrowser");
	}

	return t("profile.security.browserSession");
};

export function ProfileSecurityPage() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [currentPassword, setCurrentPassword] = useState("");
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [formError, setFormError] = useState<string | null>(null);
	const security = useQuery({
		queryFn: operationsApi.getSecuritySummary,
		queryKey: queryKeys.security(),
	});
	const sessions = useQuery({
		queryFn: operationsApi.listSessions,
		queryKey: queryKeys.sessions(),
	});
	const changePassword = useMutation({
		mutationFn: operationsApi.changePassword,
		onSuccess: async () => {
			setCurrentPassword("");
			setNewPassword("");
			setConfirmPassword("");
			await queryClient.invalidateQueries({ queryKey: queryKeys.security() });
			showToast({
				message: t("profile.security.passwordChangedMessage"),
				title: t("profile.security.passwordChanged"),
				tone: "success",
			});
		},
		onError: (error) => {
			const message = getErrorMessage(error) ?? t("profile.common.somethingWrong");
			setFormError(message);
			showToast({
				message,
				title: t("profile.security.passwordFailed"),
				tone: "error",
			});
		},
	});
	const revokeOtherSessions = useMutation({
		mutationFn: operationsApi.revokeOtherSessions,
		onSuccess: async (result) => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.sessions() });
			showToast({
				message: t("profile.security.sessionsUpdatedMessage", {
					count: result.revokedCount,
				}),
				title: t("profile.security.sessionsUpdated"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error) ?? t("profile.common.somethingWrong"),
				title: t("profile.security.couldNotSignOut"),
				tone: "error",
			});
		},
	});

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setFormError(null);

		if (newPassword !== confirmPassword) {
			setFormError(t("profile.security.passwordMismatch"));
			return;
		}

		changePassword.mutate({
			currentPassword,
			newPassword,
		});
	};

	const hasPassword = security.data?.hasPassword ?? false;
	const otherSessionCount =
		sessions.data?.filter((session) => !session.isCurrent).length ?? 0;

	return (
		<div className="space-y-4 pb-3 sm:space-y-5 sm:pb-0">
			<div className="flex items-center gap-3">
				<Button asChild size="icon" variant="outline">
					<Link to="/profile">
						<ArrowLeft className="size-4" />
					</Link>
				</Button>
				<div>
					<div className="section-eyebrow">{t("profile.security.security")}</div>
					<h1 className="type-title font-semibold">
						{t("profile.security.signInProtection")}
					</h1>
				</div>
			</div>

			<section className="grid gap-3 sm:grid-cols-2">
				<div className="premium-card p-4">
					<div className="flex items-start gap-3">
						<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/10">
							<MailCheck className="size-5 text-muted-foreground" />
						</div>
						<div>
							<div className="text-sm font-semibold">{t("profile.common.email")}</div>
							<div className="mt-1 text-sm text-muted-foreground">
								{security.data?.email ?? t("profile.common.loading")}
							</div>
							<div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/7 px-2 py-1 text-xs">
								{security.data?.emailVerified ? (
									<CheckCircle2 className="size-3.5 text-emerald-300" />
								) : (
									<AlertTriangle className="size-3.5 text-amber-300" />
								)}
								<span>
									{security.data?.emailVerified
										? t("profile.security.verified")
										: t("profile.security.notVerified")}
								</span>
							</div>
						</div>
					</div>
				</div>

				<div className="premium-card p-4">
					<div className="flex items-start gap-3">
						<div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/10">
							<ShieldCheck className="size-5 text-muted-foreground" />
						</div>
						<div>
							<div className="text-sm font-semibold">
								{t("profile.security.signInMethods")}
							</div>
							<div className="mt-2 flex flex-wrap gap-2">
								{security.data?.linkedProviders.length ? (
									security.data.linkedProviders.map((provider) => (
										<span
											className="rounded-full border border-white/10 bg-white/7 px-2 py-1 text-xs text-muted-foreground"
											key={provider}
										>
											{providerLabel(provider, t)}
										</span>
									))
								) : (
									<span className="text-sm text-muted-foreground">
										{t("profile.common.loading")}
									</span>
								)}
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="premium-card overflow-hidden">
				<div className="border-b border-white/10 px-4 py-3">
					<h2 className="text-base font-semibold">
						{t("profile.security.changePassword")}
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("profile.security.description")}
					</p>
				</div>

				<form className="space-y-4 p-4" onSubmit={submit}>
					{formError ? (
						<div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
							<AlertTriangle className="size-4" />
							<span>{formError}</span>
						</div>
					) : null}

					{!security.isPending && !hasPassword ? (
						<div className="rounded-lg border border-amber-300/30 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">
							{t("profile.security.passwordNotEnabled")}
						</div>
					) : null}

					<label className="block space-y-2">
						<span className="text-sm font-medium">
							{t("profile.security.currentPassword")}
						</span>
						<PasswordInput
							autoComplete="current-password"
							className="input-premium"
							disabled={!hasPassword || changePassword.isPending}
							onChange={(event) => setCurrentPassword(event.target.value)}
							required={hasPassword}
							value={currentPassword}
						/>
					</label>

					<label className="block space-y-2">
						<span className="text-sm font-medium">
							{t("profile.security.newPassword")}
						</span>
						<PasswordInput
							autoComplete="new-password"
							className="input-premium"
							disabled={!hasPassword || changePassword.isPending}
							minLength={8}
							onChange={(event) => setNewPassword(event.target.value)}
							required={hasPassword}
							value={newPassword}
						/>
					</label>

					<label className="block space-y-2">
						<span className="text-sm font-medium">
							{t("profile.security.confirmPassword")}
						</span>
						<PasswordInput
							autoComplete="new-password"
							className="input-premium"
							disabled={!hasPassword || changePassword.isPending}
							minLength={8}
							onChange={(event) => setConfirmPassword(event.target.value)}
							required={hasPassword}
							value={confirmPassword}
						/>
					</label>

					<Button
						className="w-full sm:w-auto"
						disabled={!hasPassword || changePassword.isPending || security.isPending}
						type="submit"
					>
						{changePassword.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<KeyRound className="size-4" />
						)}
						<span>{t("profile.security.updatePassword")}</span>
					</Button>
				</form>
			</section>

			<section className="premium-card overflow-hidden">
				<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
					<div>
						<h2 className="text-base font-semibold">
							{t("profile.security.activeSessions")}
						</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							{t("profile.security.reviewSessions")}
						</p>
					</div>
					<Button
						disabled={
							revokeOtherSessions.isPending ||
							sessions.isPending ||
							otherSessionCount === 0
						}
						onClick={() => revokeOtherSessions.mutate()}
						type="button"
						variant="outline"
					>
						{revokeOtherSessions.isPending ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<RefreshCcw className="size-4" />
						)}
						<span>{t("profile.security.signOutOtherDevices")}</span>
					</Button>
				</div>

				<div className="grid gap-2 p-3 sm:gap-3 sm:p-4">
					{sessions.isPending ? (
						<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-3 text-sm text-muted-foreground">
							{t("profile.common.loading")}
						</div>
					) : sessions.data?.length ? (
						sessions.data.map((session) => (
							<div
								className="rounded-lg border border-white/10 bg-white/6 px-3 py-3"
								key={session.id}
							>
								<div className="flex items-start gap-3">
									<div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/10">
										<MonitorSmartphone className="size-4 text-muted-foreground" />
									</div>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<div className="text-sm font-semibold">
												{formatDevice(session.userAgent, t)}
											</div>
											{session.isCurrent ? (
												<span className="rounded-full border border-emerald-300/30 bg-emerald-300/10 px-2 py-0.5 text-xs text-emerald-100">
													{t("profile.security.current")}
												</span>
											) : null}
										</div>
										<div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
											<span>
												{session.ipAddress ?? t("profile.security.noIp")}
											</span>
											<span className="inline-flex items-center gap-1">
												<Clock3 className="size-3.5" />
												{formatDateTime(session.updatedAt)}
											</span>
										</div>
									</div>
								</div>
							</div>
						))
					) : (
						<div className="rounded-lg border border-white/10 bg-white/6 px-3 py-3 text-sm text-muted-foreground">
							{t("profile.security.noActiveSessions")}
						</div>
					)}
				</div>
			</section>
		</div>
	);
}
