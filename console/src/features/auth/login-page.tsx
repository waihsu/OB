import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, KeyRound, Loader2, LogIn, MailCheck, UserRound } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { authClient } from "@/entities/auth/auth-client";
import { queryClient } from "@/app/query-client";
import { queryKeys } from "@/shared/api/query-keys";

export type LoginSearch = {
	redirect?: string;
};

const demoLoginEnabled =
	import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO_LOGIN === "true";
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

		const result = await authClient.signIn.email({
			email: email.trim(),
			password,
		});

		setSubmitting(false);

		if (result.error) {
			const message = result.error.message ?? "Sign in failed";
			setError(message);
			showToast({
				message,
				title: "Sign in failed",
				tone: "error",
			});
			return;
		}

		await session.refetch();
		await queryClient.invalidateQueries({ queryKey: queryKeys.me() });
		showToast({
			message: "Console session started.",
			title: "Signed in",
			tone: "success",
		});
		await navigate({ replace: true, to: search.redirect ?? "/" });
	};

	if (session.isPending) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-background">
				<div className="flex items-center gap-3 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>Checking session</span>
				</div>
			</div>
		);
	}

	if (session.data?.user) {
		return <Navigate to={search.redirect ?? "/"} />;
	}

	return (
		<div className="flex min-h-screen">
			<section className="hidden w-[42%] border-r border-white/10 bg-sidebar/84 px-10 py-12 backdrop-blur-xl lg:flex lg:flex-col lg:justify-between">
				<div>
					<div className="ops-eyebrow">Operations command</div>
					<div className="ops-title mt-2 font-semibold">OB Console</div>
					<p className="mt-3 max-w-sm text-sm leading-6 text-muted-foreground">
						Operational control surface for draws, bets, wallets, settlement,
						and audit review.
					</p>
				</div>

				<div className="grid grid-cols-2 gap-3 text-sm">
					<div className="ops-panel p-4">
						<div className="ops-title-sm font-semibold">SSE</div>
						<div className="mt-1 text-muted-foreground">Realtime refresh</div>
					</div>
					<div className="ops-panel p-4">
						<div className="ops-title-sm font-semibold">RBAC</div>
						<div className="mt-1 text-muted-foreground">Admin roles</div>
					</div>
				</div>
			</section>

			<main className="flex flex-1 items-center justify-center px-4 py-10">
				<form
					autoComplete="off"
					className="ops-card w-full max-w-sm space-y-5 p-5"
					onSubmit={submit}
				>
					<div>
						<h1 className="ops-title-sm font-semibold">Sign in</h1>
						<p className="mt-2 text-sm text-muted-foreground">
							Use an active admin account to continue.
						</p>
					</div>

					{error ? (
						<div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
							<AlertTriangle className="size-4" />
							<span>{error}</span>
						</div>
					) : null}

					{demoAdminCredentials ? (
						<div className="space-y-3 rounded-md border border-emerald-300/25 bg-emerald-300/10 p-3 text-sm">
							<div className="flex items-center justify-between gap-3">
								<div>
									<div className="font-medium text-emerald-100">Demo admin</div>
									<div className="mt-0.5 text-xs text-emerald-100/70">
										Read-only viewer access
									</div>
								</div>
								<Button
									className="h-8 px-3 text-xs"
									onClick={useDemoAccount}
									type="button"
									variant="outline"
								>
									<UserRound className="size-3.5" />
									<span>Use demo</span>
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
						<span className="text-sm font-medium">Email</span>
						<input
							autoComplete="off"
							className="ops-input h-10"
							name="ob-console-login-email"
							onChange={(event) => setEmail(event.target.value)}
							required
							type="email"
							value={email}
						/>
					</label>

					<label className="block space-y-2">
						<span className="text-sm font-medium">Password</span>
						<PasswordInput
							autoComplete="new-password"
							className="ops-input h-10"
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
						<span>Sign in</span>
					</Button>

					<div className="flex justify-center gap-3 text-xs text-muted-foreground">
						<Link className="underline" to="/terms">
							Terms
						</Link>
						<Link className="underline" to="/privacy">
							Privacy
						</Link>
					</div>
				</form>
			</main>
		</div>
	);
}
