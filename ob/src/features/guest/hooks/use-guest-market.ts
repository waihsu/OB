import { useQuery } from "@tanstack/react-query";
import { loadGuestMarket } from "../api/guest-market-api";

export const guestMarketQueryKey = ["public", "market"] as const;

export const useGuestMarketQuery = (enabled = true) => useQuery({
	enabled,
	queryKey: guestMarketQueryKey,
	queryFn: loadGuestMarket,
	staleTime: 15_000,
	retry: 1,
});
