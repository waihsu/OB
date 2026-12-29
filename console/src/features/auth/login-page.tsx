import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, KeyRound, Languages, Loader2, LogIn, MailCheck, UserRound } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { authClient } from "@/entities/auth/auth-client";
import { queryClient } from "@/app/query-client";
import { queryKeys } from "@/shared/api/query-keys";
import { useAdminI18n } from "@/app/admin-i18n";

export type LoginSearch = {
	redirect?: string;
};

const demoLoginEnabled = import.meta.env.VITE_ENABLE_DEMO_LOGIN === "true";
const demoAdminCredentials =
	demoLoginEnabled &&
	import.meta.env.VITE_DEMO_ADMIN_EMAIL &&
	import.meta.env.VITE_DEMO_ADMIN_PASSWORD
		? {
				email: import.meta.env.VITE_DEMO_ADMIN_EMAIL,
				password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD,
			}
		: null;

export function LoginPage() {
	const { locale, setLocale, t } = useAdminI18n();
	const navigate = useNavigate();
	const search = useSearch({ from: "/login" }) as LoginSearch;
	const session = authClient.useSession();
	const { showToast } = useToast();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setSubmitting] = useState(false);

	const useDemoAccount = () => {
		if (!demoAdminCredentials) {
			return;
		}

		setEmail(demoAdminCredentials.email);
		setPassword(demoAdminCredentials.password);
		setError(null);
	};

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);
		try {
			const result = await authClient.signIn.email({
				email: email.trim(),
				password,
			});

			if (result.error) {
				setError(result.error.message ?? t("Sign in failed"));
				return;
			}

			await session.refetch();
			await queryClient.invalidateQueries({ queryKey: queryKeys.me() });
			showToast({
				message: t("Console session started."),
				title: t("Signed in"),
				tone: "success",
			});
			await navigate({ replace: true, to: search.redirect ?? "/" });
		} catch {
			setError(t("Could not connect to the sign-in service. Try again."));
		} finally {
			setSubmitting(false);
		}
	};

	if (session.isPending) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("Checking session")}</span>
				</div>
			</div>
		);
	}

	if (session.data?.user) {
		return <Navigate to={search.redirect ?? "/"} />;
	}

	return (
		<div className="flex min-h-screen bg-background">
			<section className="relative hidden w-[42%] flex-col justify-between overflow-hidden border-r border-sidebar-border bg-sidebar px-12 py-12 lg:flex xl:px-16">
				<div>
					<div className="flex items-center gap-3">
						<div className="flex size-11 items-center justify-center rounded-xl border border-primary/20 bg-primary/10 text-primary">
							<LogIn aria-hidden="true" className="size-5" strokeWidth={1.8} />
						</div>
						<div>
							<div className="text-base font-semibold tracking-[-0.02em]">OB Console</div>
							<div className="text-xs text-muted-foreground">{t("Operator workspace")}</div>
						</div>
					</div>
					<div className="mt-20 max-w-lg">
						<div className="ops-eyebrow">{t("Financial operations")}</div>
						<div className="mt-3 text-4xl font-semibold leading-[1.1] tracking-[-0.035em] xl:text-5xl">
							{t("A clear view of every move.")}
						</div>
						<p className="mt-5 max-w-md text-base leading-7 text-muted-foreground">
							{t("Operational control surface for draws, bets, wallets, settlement, and audit review.")}
						</p>
					</div>
				</div>

				<div className="grid grid-cols-2 gap-3 text-sm">
					<div className="rounded-xl border border-border bg-card p-4">
						<div className="ops-title-sm font-semibold">SSE</div>
						<div className="mt-1 text-muted-foreground">{t("Realtime refresh")}</div>
					</div>
					<div className="rounded-xl border border-border bg-card p-4">
						<div className="ops-title-sm font-semibold">RBAC</div>
						<div className="mt-1 text-muted-foreground">{t("Admin roles")}</div>
					</div>
				</div>
			</section>

			<main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
				<form
					aria-busy={isSubmitting}
					className="ops-card w-full max-w-md space-y-6 p-6 sm:p-8"
					onSubmit={submit}
				>
					<div>
						<div className="flex items-start justify-between gap-4">
							<div>
								<div className="ops-eyebrow">{t("Secure access")}</div>
								<h1 className="ops-title mt-2 font-semibold">{t("Welcome back")}</h1>
							</div>
							<div aria-label={t("Language")} className="flex shrink-0 items-center gap-1 rounded-lg border border-border bg-secondary/60 p-1" role="group">
								<Languages aria-hidden="true" className="mx-1 size-4 text-muted-foreground" />
								{(["my", "en"] as const).map((nextLocale) => <Button key={nextLocale} aria-pressed={locale === nextLocale} onClick={() => setLocale(nextLocale)} size="sm" type="button" variant={locale === nextLocale ? "default" : "ghost"}>{nextLocale === "my" ? "မြန်" : "EN"}</Button>)}
							</div>
						</div>
						<p className="mt-2 text-sm text-muted-foreground">
							{t("Use an active admin account to continue.")}
						</p>
					</div>

					{error ? (
						<div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
							<AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
							<span>{error}</span>
						</div>
					) : null}

					{demoAdminCredentials ? (
						<div className="space-y-3 rounded-lg border border-emerald-300/20 bg-emerald-300/[0.05] p-4 text-sm">
							<div className="flex items-center justify-between gap-3">
								<div>
									<div className="font-medium text-emerald-100">{t("Demo admin")}</div>
									<div className="mt-0.5 text-xs text-emerald-100/70">
										{t("Read-only viewer access")}
									</div>
								</div>
								<Button
									disabled={isSubmitting}
									size="sm"
									onClick={useDemoAccount}
									type="button"
									variant="outline"
								>
									<UserRound className="size-3.5" />
									<span>{t("Use demo")}</span>
								</Button>
							</div>
							<div className="grid gap-2 text-emerald-100/85">
								<div className="flex min-w-0 items-center gap-2">
									<MailCheck className="size-4 shrink-0" />
									<span className="truncate">{demoAdminCredentials.email}</span>
								</div>
								<div className="flex min-w-0 items-center gap-2">
									<KeyRound className="size-4 shrink-0" />
									<span className="truncate">{demoAdminCredentials.password}</span>
								</div>
							</div>
						</div>
					) : null}

					<label className="block space-y-2">
						<span className="text-sm font-medium">{t("Email")}</span>
						<input
							autoComplete="username"
							className="ops-input h-10"
							disabled={isSubmitting}
							name="ob-console-login-email"
							onChange={(event) => setEmail(event.target.value)}
							required
							type="email"
							value={email}
						/>
					</label>

					<label className="block space-y-2">
						<span className="text-sm font-medium">{t("Password")}</span>
						<PasswordInput
							autoComplete="current-password"
							className="ops-input h-10"
							disabled={isSubmitting}
							name="ob-console-login-passcode"
							onChange={(event) => setPassword(event.target.value)}
							required
							value={password}
						/>
					</label>

					<Button className="w-full" disabled={isSubmitting} type="submit">
						{isSubmitting ? (
							<Loader2 className="size-4 animate-spin" />
						) : (
							<LogIn className="size-4" />
						)}
						<span>{t(isSubmitting ? "Signing in" : "Sign in")}</span>
					</Button>

					<div className="flex justify-center gap-3 text-xs text-muted-foreground">
						<Link className="underline" to="/terms">
							{t("Terms")}
						</Link>
						<Link className="underline" to="/privacy">
							{t("Privacy")}
						</Link>
					</div>
				</form>
			</main>
		</div>
	);
}
