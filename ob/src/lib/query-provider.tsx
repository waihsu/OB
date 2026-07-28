import { focusManager, onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Network from "expo-network";
import { type PropsWithChildren, useEffect } from "react";
import { AppState, Platform } from "react-native";

const queryClient = new QueryClient({
	defaultOptions: {
		mutations: { retry: false },
		queries: {
			gcTime: 5 * 60_000,
			refetchOnMount: false,
			refetchOnWindowFocus: false,
			retry: 1,
			staleTime: 60_000,
		},
	},
});

export function AppQueryProvider({ children }: PropsWithChildren) {
	useEffect(() => onlineManager.setEventListener((setOnline) => {
		let receivedNetworkEvent = false;
		const subscription = Network.addNetworkStateListener((state) => {
			receivedNetworkEvent = true;
			setOnline(Boolean(state.isConnected));
		});

		void Network.getNetworkStateAsync()
			.then((state) => {
				if (!receivedNetworkEvent) setOnline(Boolean(state.isConnected));
			})
			.catch(() => {
				// Network state is an enhancement; requests still report their own failure.
			});

		return subscription.remove;
	}), []);

	useEffect(() => {
		if (Platform.OS === "web") return;
		const subscription = AppState.addEventListener("change", (state) => {
			focusManager.setFocused(state === "active");
		});
		return () => subscription.remove();
	}, []);

	return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
