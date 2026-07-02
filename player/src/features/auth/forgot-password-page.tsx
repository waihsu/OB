import { Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Loader2, Mail } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/toast-context";
import { requestPasswordReset } from "./auth-api";

export function ForgotPasswordPage() {
	const { showToast } = useToast();
	const [email, setEmail] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [isSubmitted, setSubmitted] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);
		setSubmitting(true);

		try {
			await requestPasswordReset(email.trim());
			setSubmitted(true);
			showToast({
				message: "Check your inbox for the reset link.",
				title: "Email sent",
				tone: "success",
			});
		} catch (caught) {
			const message =
				caught instanceof Error ? caught.message : "Could not send reset email";
			setError(message);
			showToast({
				message,
				title: "Reset failed",
				tone: "error",
			});
		} finally {
			setSubmitting(false);
		}
	};

	return (
		<div className="min-h-screen">
			<div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.15fr_0.85fr]">
				<section className="flex flex-col justify-between border-b border-white/10 px-6 py-10 lg:border-r lg:border-b-0 lg:px-10 lg:py-12">
					<div>
						<div className="section-eyebrow">Account recovery</div>
						<div className="type-display-sm mt-2 font-semibold">OB 2D / 3D</div>
						<p className="mt-3 max-w-lg text-base font-medium text-muted-foreground">
							Get a secure reset link and return to your player desk.
						</p>
					</div>

					<div className="premium-panel px-4 py-5">
						<div className="text-sm text-muted-foreground">Reset window</div>
						<div className="type-title numeric mt-2 font-semibold">60 min</div>
					</div>
				</section>

				<main className="flex items-center justify-center px-6 py-10 lg:px-10">
					<form className="premium-card w-full max-w-sm space-y-5 p-5" onSubmit={submit}>
						<div>
							<h1 className="type-title font-semibold">Forgot password</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								Enter your email and we will send a password reset link.
							</p>
						</div>

						{error ? (
							<div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
								<AlertTriangle className="size-4" />
								<span>{error}</span>
							</div>
						) : null}

						{isSubmitted ? (
							<div className="flex items-center gap-2 rounded-lg border border-emerald-300/30 bg-emerald-300/10 px-3 py-2 text-sm text-emerald-100">
								<CheckCircle2 className="size-4" />
								<span>Reset link sent if this email exists.</span>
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

						<Button className="w-full" disabled={isSubmitting} type="submit">
							{isSubmitting ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<Mail className="size-4" />
							)}
							<span>Send reset link</span>
						</Button>

						<div className="text-center text-sm text-muted-foreground">
							<Link
								className="font-medium text-foreground underline"
								search={{ redirect: undefined }}
								to="/login"
							>
								Back to sign in
							</Link>
						</div>
					</form>
				</main>
			</div>
		</div>
	);
}
