import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useToast } from "@/components/toast-context";
import { operationsApi } from "@/entities/operations/api";
import type { BetFilters, BetStatus } from "@/entities/operations/types";
import { queryKeys } from "@/shared/api/query-keys";
import { formatAmount, getErrorMessage } from "../utils/bet-formatters";

const PAGE_SIZE = 12;

const toDateFilterStart = (value: string) =>
	value ? new Date(`${value}T00:00:00`).toISOString() : undefined;

const toDateFilterEnd = (value: string) =>
	value ? new Date(`${value}T23:59:59.999`).toISOString() : undefined;

export function useBetsPage() {
	const { t } = useTranslation();
	const queryClient = useQueryClient();
	const { showToast } = useToast();
	const [dateFrom, setDateFromValue] = useState("");
	const [dateTo, setDateToValue] = useState("");
	const [page, setPage] = useState(0);
	const [status, setStatus] = useState<BetStatus | "all">("all");
	const filters = useMemo<BetFilters>(
		() => ({
			dateFrom: toDateFilterStart(dateFrom),
			dateTo: toDateFilterEnd(dateTo),
			limit: PAGE_SIZE + 1,
			offset: page * PAGE_SIZE,
			status: status === "all" ? undefined : status,
		}),
		[dateFrom, dateTo, page, status],
	);
	const bets = useQuery({
		queryFn: () => operationsApi.listBets(filters),
		queryKey: queryKeys.bets(filters),
	});
	const draws = useQuery({
		queryFn: () => operationsApi.listDraws({ limit: 100 }),
		queryKey: queryKeys.draws({ limit: 100 }),
	});
	const ledger = useQuery({
		queryFn: () => operationsApi.listLedger(),
		queryKey: queryKeys.ledger(),
	});
	const walletLimits = useQuery({
		queryFn: operationsApi.getWalletTransactionLimits,
		queryKey: queryKeys.walletTransactionLimits(),
	});
	const drawsById = useMemo(
		() => new Map((draws.data ?? []).map((draw) => [draw.id, draw])),
		[draws.data],
	);
	const betRows = (bets.data ?? []).slice(0, PAGE_SIZE);
	const hasNextPage = (bets.data?.length ?? 0) > PAGE_SIZE;
	const ledgerRows = ledger.data ?? [];
	const pendingCount = betRows.filter((bet) => bet.status === "pending").length;
	const wonCount = betRows.filter((bet) => bet.status === "won").length;
	const totalStake = betRows.reduce((sum, bet) => sum + bet.amount, 0);
	const setDateFrom = (value: string) => {
		setPage(0);
		setDateFromValue(value);
		if (dateTo && value && value > dateTo) {
			setDateToValue(value);
		}
	};
	const setDateTo = (value: string) => {
		setPage(0);
		setDateToValue(value);
	};
	const setStatusFilter = (value: BetStatus | "all") => {
		setPage(0);
		setStatus(value);
	};
	const clearFilters = () => {
		setPage(0);
		setDateFromValue("");
		setDateToValue("");
		setStatus("all");
	};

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
				message: t("bets.toast.betCancelledMessage", {
					amount: formatAmount(_result.refundAmount),
					fee: formatAmount(_result.cancellationFee),
					number: bet?.number ?? _result.bet.number,
				}),
				title: t("bets.toast.betCancelled"),
				tone: "success",
			});
		},
		onError: (error) => {
			showToast({
				message: getErrorMessage(error),
				title: t("bets.toast.cancelFailed"),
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
		cancellationFeePercent: walletLimits.data?.betCancelFeePercent,
		cancellationTermsError: walletLimits.isError,
		clearFilters,
		dateFrom,
		dateTo,
		drawsById,
		hasNextPage,
		ledger,
		ledgerRows,
		page,
		pageSize: PAGE_SIZE,
		pendingCount,
		refresh,
		setDateFrom,
		setDateTo,
		setPage,
		setStatus: setStatusFilter,
		status,
		totalStake,
		wonCount,
	};
}
