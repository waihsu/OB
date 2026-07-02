import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Loader2, LockKeyhole } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/toast-context";
import { resetPassword } from "./auth-api";

export type ResetPasswordSearch = {
	error?: string;
	token?: string;
};

export function ResetPasswordPage() {
	const navigate = useNavigate();
	const search = useSearch({ from: "/reset-password" }) as ResetPasswordSearch;
	const { showToast } = useToast();
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [error, setError] = useState<string | null>(
		search.error ? "This reset link is invalid or expired." : null,
	);
	const [isSubmitted, setSubmitted] = useState(false);
	const [isSubmitting, setSubmitting] = useState(false);

	const submit = async (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		setError(null);

		if (!search.token) {
			setError("This reset link is missing a token.");
			return;
		}

		if (password !== confirmPassword) {
			setError("Passwords do not match.");
			return;
		}

		setSubmitting(true);

		try {
			await resetPassword({
				newPassword: password,
				token: search.token,
			});
			setSubmitted(true);
			showToast({
				message: "You can sign in with your new password.",
				title: "Password updated",
				tone: "success",
			});
			window.setTimeout(() => {
				void navigate({
					replace: true,
					search: { redirect: undefined },
					to: "/login",
				});
			}, 900);
		} catch (caught) {
			const message =
				caught instanceof Error ? caught.message : "Could not reset password";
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
							Set a new password and keep your wallet access protected.
						</p>
					</div>

					<div className="premium-panel px-4 py-5">
						<div className="text-sm text-muted-foreground">Session policy</div>
						<div className="type-title mt-2 font-semibold">Revoke old sessions</div>
					</div>
				</section>

				<main className="flex items-center justify-center px-6 py-10 lg:px-10">
					<form className="premium-card w-full max-w-sm space-y-5 p-5" onSubmit={submit}>
						<div>
							<h1 className="type-title font-semibold">Reset password</h1>
							<p className="mt-2 text-sm text-muted-foreground">
								Choose a new password with at least 8 characters.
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
								<span>Password updated.</span>
							</div>
						) : null}

						<label className="block space-y-2">
							<span className="text-sm font-medium">New password</span>
							<PasswordInput
								autoComplete="new-password"
								className="input-premium"
								minLength={8}
								onChange={(event) => setPassword(event.target.value)}
								required
								value={password}
							/>
						</label>

						<label className="block space-y-2">
							<span className="text-sm font-medium">Confirm password</span>
							<PasswordInput
								autoComplete="new-password"
								className="input-premium"
								minLength={8}
								onChange={(event) => setConfirmPassword(event.target.value)}
								required
								value={confirmPassword}
							/>
						</label>

						<Button
							className="w-full"
							disabled={isSubmitting || isSubmitted || !search.token}
							type="submit"
						>
							{isSubmitting ? (
								<Loader2 className="size-4 animate-spin" />
							) : (
								<LockKeyhole className="size-4" />
							)}
							<span>Update password</span>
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
