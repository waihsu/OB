import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { ToastProvider } from "@/components/toast";
import { AdminI18nProvider } from "./admin-i18n";
import { router } from "./router";
import { queryClient } from "./query-client";

export function AppProviders() {
	return (
		<AdminI18nProvider>
			<QueryClientProvider client={queryClient}>
				<ToastProvider>
					<RouterProvider router={router} />
				</ToastProvider>
			</QueryClientProvider>
		</AdminI18nProvider>
	);
}
