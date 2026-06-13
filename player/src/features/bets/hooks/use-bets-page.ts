import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { BetStatus } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

export function useBetsPage() {
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [status, setStatus] = useState<BetStatus | "all">("all");
	const bets = useQuery({
		queryFn: () => operationsApi.listBets(status === "all" ? {} : { status }),
		queryKey: queryKeys.bets(status === "all" ? undefined : { status }),
	});
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws({ limit: 100 }),
		queryKey: queryKeys.draws({ limit: 100 }),
	});
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(),
		queryKey: queryKeys.ledger(),
	});
	const drawsById = useMemo(
		() => new Map((draws.data ?? []).map((draw) => [draw.id, draw])),
		[draws.data],
	);
	const betRows = bets.data ?? [];
	const ledgerRows = ledger.data ?? [];
	const pendingCount = betRows.filter((bet) => bet.status === "pending").length;
	const wonCount = betRows.filter((bet) => bet.status === "won").length;
	const totalStake = betRows.reduce((sum, bet) => sum + bet.amount, 0);

	const cancelBet = useMutation({
		mutationFn: operationsApi.cancelBet,
		onSuccess: async (_result, betId) => {
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: queryKeys.bets() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.ledger() }),
				queryClient.invalidateQueries({ queryKey: queryKeys.me() }),
			]);
			const bet = (bets.data ?? []).find((item) => item.id === betId);
			showToast({
				message: bet
					? `#${bet.number} for ${formatAmount(bet.amount)} was cancelled.`
					: "The selected bet was cancelled.",
				title: "Bet cancelled",
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: "Cancel failed",
				tone: "error",
			});
		},
	});

	const refresh = () => {
		void queryClient.invalidateQueries({ queryKey: queryKeys.bets() });
		void queryClient.invalidateQueries({ queryKey: queryKeys.draws() });
		void queryClient.invalidateQueries({ queryKey: queryKeys.ledger() });
	};

	return {
		betRows,
		bets,
		cancelBet,
		drawsById,
		ledger,
		ledgerRows,
		pendingCount,
		refresh,
		setStatus,
		status,
		totalStake,
		wonCount,
	};
}
