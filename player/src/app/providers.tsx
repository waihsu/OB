import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { ToastProvider } from "@/components/toast";
import { AppErrorBoundary } from "./app-error-boundary";
import { router } from "./router";
import { queryClient } from "./query-client";
import { ThemeProvider } from "./theme";

export function AppProviders() {
	return (
		<AppErrorBoundary>
			<QueryClientProvider client={queryClient}>
				<ThemeProvider>
					<ToastProvider>
						<RouterProvider router={router} />
					</ToastProvider>
				</ThemeProvider>
			</QueryClientProvider>
		</AppErrorBoundary>
	);
}
