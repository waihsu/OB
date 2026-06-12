import { createFileRoute } from "@tanstack/react-router";
import { SignupPage } from "@/features/auth/signup-page";

const signupSearchValidator = (search: Record<string, unknown>) => ({
	redirect:
		typeof search.redirect === "string" && search.redirect.startsWith("/")
			? search.redirect
			: undefined,
});

export const Route = createFileRoute("/signup")({
	component: SignupPage,
	validateSearch: signupSearchValidator,
});
