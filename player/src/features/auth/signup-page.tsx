import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, Loader2, UserPlus } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { queryClient } from "@/app/query-client";
import { authClient } from "@/entities/auth/auth-client";
import { queryKeys } from "@/shared/api/query-keys";
import { getEmailVerificationCallbackUrl } from "./auth-api";

type SignupSearch = {
	redirect?: string;
};

export function SignupPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/signup" }) as SignupSearch;
	const session = authClient.useSession();
	const { showToast } = useToast();
	const [name, setName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		const result = await authClient.signUp.email({
			callbackURL: getEmailVerificationCallbackUrl(),
			email: email.trim(),
			name: name.trim(),
			password,
		});

		setSubmitting(false);

		if (result.error) {
			const message = result.error.message ?? "Sign up failed";
			setError(message);
			showToast({
				message,
				title: "Account creation failed",
				tone: "error",
			});
			return;
		}

		await session.refetch();
		await queryClient.invalidateQueries({ queryKey: queryKeys.me() });
		showToast({
			message: "Check your inbox to verify your email.",
			title: "Account created",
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
							Create an account, fund your wallet, bet when draws open.
						</p>
					</div>

					<div className="grid gap-4 sm:grid-cols-3">
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">Numbers</div>
							<div className="type-title numeric mt-2 font-semibold">00-99</div>
						</div>
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">Wallet</div>
							<div className="type-title mt-2 font-semibold">Requests</div>
						</div>
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">Results</div>
							<div className="type-title mt-2 font-semibold">Live</div>
						</div>
					</div>
				</section>

				<main className="flex items-center justify-center px-6 py-10 lg:px-10">
					<form className="premium-card w-full max-w-sm space-y-5 p-5" onSubmit={submit}>
						<div>
							<h1 className="type-title font-semibold">Player sign up</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								Create your account to start using the player app.
							</p>
						</div>

						{error ? (
							<div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
								<AlertTriangle className="size-4" />
								<span>{error}</span>
							</div>
						) : null}

						<label className="block space-y-2">
							<span className="text-sm font-medium">Name</span>
							<input
								autoComplete="name"
								className="input-premium"
								onChange={(event) => setName(event.target.value)}
								required
								value={name}
							/>
						</label>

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
							<PasswordInput
								autoComplete="new-password"
								className="input-premium"
								minLength={8}
								onChange={(event) => setPassword(event.target.value)}
								required
								value={password}
							/>
						</label>

						<Button className="w-full" disabled={isSubmitting} type="submit">
							{isSubmitting ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<UserPlus className="size-4" />
							)}
							<span>Create account</span>
						</Button>

						<div className="text-center text-sm text-muted-foreground">
							Already have an account?{" "}
							<Link
								className="font-medium text-foreground underline"
								search={{ redirect: search.redirect }}
								to="/login"
							>
								Sign in
							</Link>
						</div>
					</form>
				</main>
			</div>
		</div>
	);
}
