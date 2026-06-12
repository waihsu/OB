import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/features/auth/login-page";

const loginSearchValidator = (search: Record<string, unknown>) => ({
	redirect:
		typeof search.redirect === "string" && search.redirect.startsWith("/")
			? search.redirect
			: undefined,
});

export const Route = createFileRoute("/login")({
	component: LoginPage,
	validateSearch: loginSearchValidator,
});
