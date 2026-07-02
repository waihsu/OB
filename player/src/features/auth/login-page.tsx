import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import {
	AlertTriangle,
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
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
	const [isGoogleSubmitting, setGoogleSubmitting] = useState(false);
	const [isSendingVerification, setSendingVerification] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const useDemoAccount = () => {
		if (!demoPlayerCredentials) {
			return;
		}

		setEmail(demoPlayerCredentials.email);
		setPassword(demoPlayerCredentials.password);
		setError(null);
		setVerificationEmail(null);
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
			const message = result.error.message ?? "Sign in failed";

			if (
				result.error.code === "EMAIL_NOT_VERIFIED" ||
				message.toLowerCase().includes("email not verified")
			) {
				setVerificationEmail(trimmedEmail);
				showToast({
					message: "Check your inbox, or resend the verification email below.",
					title: "Email verification required",
					tone: "info",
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

	const signInWithGoogle = async () => {
		setError(null);
		setVerificationEmail(null);
		setGoogleSubmitting(true);

		const result = await authClient.signIn.social({
			callbackURL: getAuthCallbackUrl(search.redirect),
			provider: "google",
		});

		if (result.error) {
			const message = result.error.message ?? "Google sign in failed";
			setGoogleSubmitting(false);
			setError(message);
			showToast({
				message,
				title: "Google sign in failed",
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
				message: "Check your inbox for the verification link.",
				title: "Verification sent",
				tone: "success",
			});
		} catch (caught) {
			const message =
				caught instanceof Error
					? caught.message
					: "Could not send verification email";
			setError(message);
			showToast({
				message,
				title: "Send failed",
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
						<div className="type-display-sm mt-2 font-semibold">OB 2D / 3D</div>
						<p className="mt-3 max-w-lg text-base font-medium text-muted-foreground">
							Live draws, fast entry, clear wallet control.
						</p>
					</div>

					<div className="grid gap-4 sm:grid-cols-3">
						<div className="premium-panel px-4 py-5">
							<div className="text-sm text-muted-foreground">Live draws</div>
							<div className="type-title numeric mt-2 font-semibold">
								00-99 / 000-999
							</div>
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
					<form
						autoComplete="off"
						className="premium-card w-full max-w-sm space-y-5 p-5"
						onSubmit={submit}
					>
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

						{verificationEmail ? (
							<div className="space-y-3 rounded-lg border border-sky-300/25 bg-sky-300/10 p-3 text-sm text-sky-100">
								<div className="flex items-start gap-2">
									<MailCheck className="mt-0.5 size-4 shrink-0" />
									<div>
										<div className="font-medium">Email verification required</div>
										<div className="mt-1 text-sky-100/78">
											Check the inbox for {verificationEmail}.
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
									<span>Resend verification</span>
								</Button>
							</div>
						) : null}

						{demoPlayerCredentials ? (
							<div className="space-y-3 rounded-lg border border-emerald-300/25 bg-emerald-300/10 p-3 text-sm">
								<div className="flex items-center justify-between gap-3">
									<div className="font-medium text-emerald-100">Demo player</div>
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
									<span>Continue with Google</span>
								</Button>

								<div className="flex items-center gap-3 text-xs text-muted-foreground">
									<div className="h-px flex-1 bg-border" />
									<span>or</span>
									<div className="h-px flex-1 bg-border" />
								</div>
							</>
						) : null}

						<label className="block space-y-2">
							<span className="text-sm font-medium">Email</span>
							<input
								autoComplete="off"
								className="input-premium"
								name="ob-player-login-email"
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
								name="ob-player-login-passcode"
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
		</div>
	);
}
