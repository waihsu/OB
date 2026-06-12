import { Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, Loader2, LogIn } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { authClient } from "@/entities/auth/auth-client";
import { queryClient } from "@/app/query-client";
import { queryKeys } from "@/shared/api/query-keys";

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
				<form className="ops-card w-full max-w-sm space-y-5 p-5" onSubmit={submit}>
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

					<label className="block space-y-2">
						<span className="text-sm font-medium">Email</span>
						<input
							autoComplete="email"
							className="ops-input h-10"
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
							className="ops-input h-10"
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
				</form>
			</main>
		</div>
	);
}
