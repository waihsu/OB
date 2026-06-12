import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			refetchOnReconnect: false,
			gcTime: 10 * 60_000,
			retry: 1,
			staleTime: 60_000,
		},
	},
});
