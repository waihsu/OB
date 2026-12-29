import { createFileRoute } from "@tanstack/react-router";
import { VerifyEmailPage } from "@/features/auth/verify-email-page";

const verifyEmailSearchValidator = (search: Record<string, unknown>) => ({
	email: typeof search.email === "string" ? search.email : undefined,
	error: typeof search.error === "string" ? search.error : undefined,
	redirect:
		typeof search.redirect === "string" && search.redirect.startsWith("/")
			? search.redirect
			: undefined,
	status: typeof search.status === "string" ? search.status : undefined,
});

export const Route = createFileRoute("/verify-email")({
	component: VerifyEmailPage,
	validateSearch: verifyEmailSearchValidator,
});
