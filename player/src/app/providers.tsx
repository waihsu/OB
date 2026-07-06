import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { ToastProvider } from "@/components/toast";
import { router } from "./router";
import { queryClient } from "./query-client";
import { ThemeProvider } from "./theme";

export function AppProviders() {
	return (
		<QueryClientProvider client={queryClient}>
			<ThemeProvider>
				<ToastProvider>
					<RouterProvider router={router} />
				</ToastProvider>
			</ThemeProvider>
		</QueryClientProvider>
	);
}
