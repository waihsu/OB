import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { operationsApi } from "@/entities/operations/api";
import { queryKeys } from "@/shared/api/query-keys";
import { formatDateInput, getDayRange } from "../utils/report-formatters";

export function useDailyReportPage() {
	const queryClient = useQueryClient();
	const [date, setDate] = useState(formatDateInput(new Date()));
	const reportDate = date || formatDateInput(new Date());
	const range = useMemo(() => getDayRange(reportDate), [reportDate]);
	const report = useQuery({
		queryFn: () => operationsApi.getDailyReport(range),
		queryKey: queryKeys.reports({ daily: range }),
	});
	const profile = useQuery({
		queryFn: operationsApi.getMe,
		queryKey: queryKeys.me(),
	});
	const signoff = useQuery({
		queryFn: () => operationsApi.getDailyReportSignoff(reportDate),
		queryKey: queryKeys.reports({ signoff: reportDate }),
	});
	const signOffReport = useMutation({
		mutationFn: operationsApi.signOffDailyReport,
		onSuccess: async () => {
			await queryClient.invalidateQueries({ queryKey: queryKeys.reports() });
			await queryClient.invalidateQueries({ queryKey: queryKeys.audit() });
		},
	});
	const refreshReports = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.reports() });

	return {
		date,
		profile,
		refreshReports,
		report,
		reportDate,
		signOffReport,
		signoff,
		setDate,
	};
}
