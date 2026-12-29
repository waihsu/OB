import { createFileRoute } from "@tanstack/react-router";
import { ResetPasswordPage } from "@/features/auth/reset-password-page";

const resetPasswordSearchValidator = (search: Record<string, unknown>) => ({
	error: typeof search.error === "string" ? search.error : undefined,
	token: typeof search.token === "string" ? search.token : undefined,
});

export const Route = createFileRoute("/reset-password")({
	component: ResetPasswordPage,
	validateSearch: resetPasswordSearchValidator,
});
