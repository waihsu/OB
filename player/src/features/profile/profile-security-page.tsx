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

const formatDateTime = (value: string, language?: string) =>
	new Intl.DateTimeFormat(language?.toLowerCase().startsWith("my") ? "my-MM" : "en-US", {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "Asia/Yangon",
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
	const { i18n, t } = useTranslation();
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
		<div className="profile-page-shell grid gap-4 pb-3 sm:gap-5 sm:pb-0">
			<div className="profile-subpage-header">
				<Button asChild className="profile-back-button" size="icon" variant="outline">
					<Link to="/profile">
						<ArrowLeft className="size-4" />
					</Link>
				</Button>
				<div>
					<h1 className="type-title font-semibold">
						{t("profile.security.signInProtection")}
					</h1>
				</div>
			</div>

			<section className="profile-security-summary-grid">
				{security.isError ? (
					<div className="profile-alert profile-alert-error col-span-full" role="alert">
						<span>{t("profile.security.loadError")}</span>
						<Button onClick={() => void security.refetch()} type="button" variant="outline">
							{t("profile.overview.retry")}
						</Button>
					</div>
				) : null}
				<div className="profile-security-tile">
					<div className="flex items-start gap-3">
						<div className="profile-record-icon">
							<MailCheck className="size-5 text-muted-foreground" />
						</div>
						<div>
							<div className="text-sm font-semibold">{t("profile.common.email")}</div>
							<div className="mt-1 text-sm text-muted-foreground">
								{security.data?.email ?? (security.isError ? t("profile.security.dataUnavailable") : t("profile.common.loading"))}
							</div>
							<div className="profile-security-chip mt-2">
								{security.data?.emailVerified ? (
									<CheckCircle2 className="size-3.5 text-emerald-300" />
								) : (
									<AlertTriangle className="size-3.5 text-amber-300" />
								)}
								<span>
									{security.data?.emailVerified
										? t("profile.security.verified")
									: security.data
										? t("profile.security.notVerified")
										: t("profile.security.dataUnavailable")}
								</span>
							</div>
						</div>
					</div>
				</div>

				<div className="profile-security-tile">
					<div className="flex items-start gap-3">
						<div className="profile-record-icon">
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
											className="profile-security-chip"
											key={provider}
										>
											{providerLabel(provider, t)}
										</span>
									))
								) : security.isError ? (
									<span className="text-sm text-muted-foreground">{t("profile.security.dataUnavailable")}</span>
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

			<section className="profile-panel-card overflow-hidden">
				<div className="profile-panel-header">
					<h2 className="text-base font-semibold">
						{t("profile.security.changePassword")}
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("profile.security.description")}
					</p>
				</div>

				<form className="profile-form-body" onSubmit={submit}>
					{formError ? (
						<div className="profile-alert profile-alert-error">
							<AlertTriangle className="size-4" />
							<span>{formError}</span>
						</div>
					) : null}

					{security.isSuccess && !hasPassword ? (
						<div className="profile-alert profile-alert-warning">
							{t("profile.security.passwordNotEnabled")}
						</div>
					) : null}

					<label className="profile-field">
						<span className="profile-field-label">
							{t("profile.security.currentPassword")}
						</span>
						<PasswordInput
							autoComplete="current-password"
							className="input-premium"
							disabled={!hasPassword || changePassword.isPending || security.isError}
							onChange={(event) => setCurrentPassword(event.target.value)}
							required={hasPassword}
							value={currentPassword}
						/>
					</label>

					<label className="profile-field">
						<span className="profile-field-label">
							{t("profile.security.newPassword")}
						</span>
						<PasswordInput
							autoComplete="new-password"
							className="input-premium"
							disabled={!hasPassword || changePassword.isPending || security.isError}
							minLength={8}
							onChange={(event) => setNewPassword(event.target.value)}
							required={hasPassword}
							value={newPassword}
						/>
					</label>

					<label className="profile-field">
						<span className="profile-field-label">
							{t("profile.security.confirmPassword")}
						</span>
						<PasswordInput
							autoComplete="new-password"
							className="input-premium"
							disabled={!hasPassword || changePassword.isPending || security.isError}
							minLength={8}
							onChange={(event) => setConfirmPassword(event.target.value)}
							required={hasPassword}
							value={confirmPassword}
						/>
					</label>

					<Button
						className="w-full sm:w-auto"
						disabled={!hasPassword || changePassword.isPending || security.isPending || security.isError}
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

			<section className="profile-panel-card overflow-hidden">
				<div className="profile-panel-header profile-panel-header-actions">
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
						<div className="profile-session-row text-sm text-muted-foreground">
							{t("profile.common.loading")}
						</div>
					) : sessions.isError ? (
						<div className="profile-session-row flex flex-wrap items-center justify-between gap-3 text-sm text-destructive" role="alert">
							<span>{t("profile.security.sessionsUnavailable")}</span>
							<Button onClick={() => void sessions.refetch()} size="sm" type="button" variant="outline">
								{t("profile.overview.retry")}
							</Button>
						</div>
					) : sessions.data?.length ? (
						sessions.data.map((session) => (
							<div
								className="profile-session-row"
								key={session.id}
							>
								<div className="flex items-start gap-3">
									<div className="profile-session-icon">
										<MonitorSmartphone className="size-4 text-muted-foreground" />
									</div>
									<div className="min-w-0 flex-1">
										<div className="flex flex-wrap items-center gap-2">
											<div className="text-sm font-semibold">
												{formatDevice(session.userAgent, t)}
											</div>
											{session.isCurrent ? (
												<span className="profile-current-session">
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
										{formatDateTime(session.updatedAt, i18n.resolvedLanguage ?? i18n.language)}
											</span>
										</div>
									</div>
								</div>
							</div>
						))
					) : (
						<div className="profile-session-row text-sm text-muted-foreground">
							{t("profile.security.noActiveSessions")}
						</div>
					)}
				</div>
			</section>
		</div>
	);
}
