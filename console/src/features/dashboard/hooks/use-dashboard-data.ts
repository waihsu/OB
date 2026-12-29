import { useQueries, useQuery } from "@tanstack/react-query";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { formatDateInput, getDayRange } from "@/features/reports/utils/report-formatters";
import { displayDrawStatus } from "../utils/draw-state";

export const useDashboardData = () => {
	const businessDate = formatDateInput(new Date());
	const financialHealthQuery = useQuery({
		queryFn: () => operationsApi.getDailyReport(getDayRange(businessDate)),
		queryKey: ["dashboard-finance", businessDate],
	});
	const [drawsQuery, betsQuery, ledgerQuery, auditQuery, walletRequestsQuery] =
		useQueries({
			queries: [
				{
					queryFn: () => operationsApi.listDraws({ limit: 100 }),
					queryKey: queryKeys.draws({ limit: 100 }),
				},
				{
					queryFn: () => operationsApi.listBets({ limit: 100 }),
					queryKey: queryKeys.bets({ limit: 100 }),
				},
				{
					queryFn: () => operationsApi.listLedger({ limit: 6 }),
					queryKey: queryKeys.ledger({ limit: 6 }),
				},
				{
					queryFn: () => operationsApi.listAudit({ limit: 6 }),
					queryKey: queryKeys.audit({ limit: 6 }),
				},
				{
					queryFn: () =>
						operationsApi.listWalletRequests({ limit: 100, status: "pending" }),
					queryKey: queryKeys.walletRequests({ limit: 100, status: "pending" }),
				},
			],
		});
	const draws = drawsQuery.data ?? [];
	const bets = betsQuery.data ?? [];
	const ledger = ledgerQuery.data ?? [];
	const audit = auditQuery.data ?? [];
	const walletRequests = walletRequestsQuery.data ?? [];
	const pendingBets = bets.filter((bet) => bet.status === "pending");
	const openDraws = draws.filter((draw) => displayDrawStatus(draw) === "open");
	const awaitingSettlement = draws.filter((draw) => draw.status === "resulted");
	const waitingResult = draws.filter((draw) => displayDrawStatus(draw) === "closed");
	const pendingExposure = pendingBets.reduce((total, bet) => total + bet.amount, 0);
	const ledgerTotal = ledger.reduce((total, entry) => total + entry.amount, 0);
	const highValuePendingBets = pendingBets.filter((bet) => bet.amount >= 100_000);
	const financialIssues = financialHealthQuery.data
		? Number(financialHealthQuery.data.operations.safeBuffer < 0) +
			Number((financialHealthQuery.data.treasury.latestReconciliationDiscrepancy ?? 0) !== 0)
		: 0;
	const hasActionRequired =
		walletRequests.length > 0 ||
		waitingResult.length > 0 ||
		awaitingSettlement.length > 0 ||
		highValuePendingBets.length > 0 ||
		financialIssues > 0;
	const operationalAlertCount =
		walletRequests.length +
		waitingResult.length +
		awaitingSettlement.length +
		highValuePendingBets.length;
	const alertCount = financialHealthQuery.isPending || financialHealthQuery.isError
		? null
		: operationalAlertCount + financialIssues;
	const hasLoadError = financialHealthQuery.isError || [
		drawsQuery,
		betsQuery,
		ledgerQuery,
		auditQuery,
		walletRequestsQuery,
	].some((query) => query.isError);

	return {
		alertCount,
		audit,
		awaitingSettlement,
		bets,
		draws,
		financialIssues,
		hasActionRequired,
		hasLoadError,
		highValuePendingBets,
		ledger,
		ledgerTotal,
		openDraws,
		pendingBets,
		pendingExposure,
		walletRequests,
	};
};
