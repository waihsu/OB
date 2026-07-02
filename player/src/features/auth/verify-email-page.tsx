import { useNavigate, useSearch } from "@tanstack/react-router";
import {
	AlertTriangle,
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
	const initialEmail = search.email ?? session.data?.user.email ?? "";
	const [email, setEmail] = useState(initialEmail);
	const [error, setError] = useState<string | null>(
		search.error ? "This verification link is invalid or expired." : null,
	);
	const [isSending, setSending] = useState(false);
	const [isSigningOut, setSigningOut] = useState(false);
	const [hasSyncedVerification, setSyncedVerification] = useState(false);
	const isVerified = search.status === "success" || session.data?.user.emailVerified;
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
			setError("Email is required.");
			return;
		}

		setSending(true);

		try {
			await sendVerificationEmail(trimmedEmail);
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
					<span>Checking email status</span>
				</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen">
			<div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.15fr_0.85fr]">
				<section className="flex flex-col justify-between border-b border-white/10 px-6 py-10 lg:border-r lg:border-b-0 lg:px-10 lg:py-12">
					<div>
						<div className="section-eyebrow">Email security</div>
						<div className="type-display-sm mt-2 font-semibold">OB 2D / 3D</div>
						<p className="mt-3 max-w-lg text-base font-medium text-muted-foreground">
							Verify your email before entering protected player areas.
						</p>
					</div>

					<div className="premium-panel px-4 py-5">
						<div className="text-sm text-muted-foreground">Verification</div>
						<div className="type-title mt-2 font-semibold">
							{isVerified ? "Complete" : "Required"}
						</div>
					</div>
				</section>

				<main className="flex items-center justify-center px-6 py-10 lg:px-10">
					<form className="premium-card w-full max-w-sm space-y-5 p-5" onSubmit={submit}>
						<div>
							<h1 className="type-title font-semibold">
								{isVerified ? "Email verified" : "Verify your email"}
							</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								{isVerified
									? "Your account email is confirmed."
									: "Open the email we sent you, or request a fresh link."}
							</p>
						</div>

						{error ? (
							<div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
								<AlertTriangle className="size-4" />
								<span>{error}</span>
							</div>
						) : null}

						{isVerified ? (
							<div className="flex items-center gap-2 rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm text-emerald-100">
								<CheckCircle2 className="size-4" />
								<span>Verification complete.</span>
							</div>
						) : (
							<div className="flex items-center gap-2 rounded-lg border border-sky-300/25 bg-sky-300/10 px-3 py-2 text-sm text-sky-100">
								<MailCheck className="size-4" />
								<span>Check your inbox and spam folder.</span>
							</div>
						)}

						{!isVerified ? (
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
						) : null}

						{isVerified ? (
							<Button
								className="w-full"
								onClick={() => void navigate({ replace: true, to: redirectTo })}
								type="button"
							>
								<CheckCircle2 className="size-4" />
								<span>Continue</span>
							</Button>
						) : (
							<Button
								className="w-full"
								disabled={isSending || !email.trim()}
								type="submit"
							>
								{isSending ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<Send className="size-4" />
								)}
								<span>Resend verification</span>
							</Button>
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
								<span>Back to sign in</span>
							</Button>
						</div>
					</form>
				</main>
			</div>
		</div>
	);
}
