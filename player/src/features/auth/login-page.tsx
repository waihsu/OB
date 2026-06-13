import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, Loader2, LogIn } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { queryClient } from "@/app/query-client";
import { authClient } from "@/entities/auth/auth-client";
import { queryKeys } from "@/shared/api/query-keys";
import { getEmailVerificationCallbackUrl } from "./auth-api";

export type LoginSearch = {
	redirect?: string;
};

export function LoginPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/login" }) as LoginSearch;
	const session = authClient.useSession();
	const { showToast } = useToast();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		const result = await authClient.signIn.email({
			callbackURL: getEmailVerificationCallbackUrl(),
			email: email.trim(),
			password,
		});

		setSubmitting(false);

		if (result.error) {
			const message = result.error.message ?? "Sign in failed";

			if (
				result.error.code === "EMAIL_NOT_VERIFIED" ||
				message.toLowerCase().includes("email not verified")
			) {
				showToast({
					message: "Check your inbox for the verification link.",
					title: "Email verification required",
					tone: "info",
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
				return;
			}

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
			message: "Welcome back.",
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
		<div className="min-h-screen">
			<div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.15fr_0.85fr]">
				<section className="flex flex-col justify-between border-b border-white/10 px-6 py-10 lg:border-r lg:border-b-0 lg:px-10 lg:py-12">
					<div>
						<div className="section-eyebrow">Player desk</div>
						<div className="type-display-sm mt-2 font-semibold">OB 2D</div>
						<p className="mt-3 max-w-lg text-base font-medium text-muted-foreground">
							Live draws, fast entry, clear wallet control.
						</p>
					</div>

					<div className="grid gap-4 sm:grid-cols-3">
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">Live draws</div>
							<div className="type-title numeric mt-2 font-semibold">00-99</div>
						</div>
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">Wallet</div>
							<div className="type-title mt-2 font-semibold">Realtime</div>
						</div>
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">History</div>
							<div className="type-title mt-2 font-semibold">My bets</div>
						</div>
					</div>
				</section>

				<main className="flex items-center justify-center px-6 py-10 lg:px-10">
					<form className="premium-card w-full max-w-sm space-y-5 p-5" onSubmit={submit}>
						<div>
							<h1 className="type-title font-semibold">Player sign in</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								Use your player account to continue.
							</p>
						</div>

						{error ? (
							<div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
								<AlertTriangle className="size-4" />
								<span>{error}</span>
							</div>
						) : null}

						<label className="block space-y-2">
							<span className="text-sm font-medium">Email</span>
							<input
								autoComplete="email"
								className="input-premium"
								onChange={(event) => setEmail(event.target.value)}
								required
								type="email"
								value={email}
							/>
						</label>

						<label className="block space-y-2">
							<span className="text-sm font-medium">Password</span>
							<input
								autoComplete="current-password"
								className="input-premium"
								onChange={(event) => setPassword(event.target.value)}
								required
								type="password"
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

						<div className="text-center text-sm text-muted-foreground">
							<Link
								className="font-medium text-foreground underline"
								to="/forgot-password"
							>
								Forgot password?
							</Link>
						</div>

						<div className="text-center text-sm text-muted-foreground">
							No account yet?{" "}
							<Link
								className="font-medium text-foreground underline"
								search={{ redirect: search.redirect }}
								to="/signup"
							>
								Sign up
							</Link>
						</div>
					</form>
				</main>
			</div>
		</div>
	);
}
