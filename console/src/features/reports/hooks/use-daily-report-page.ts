import { useQuery, useQueryClient } from "@tanstack/react-query";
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
	const refreshReports = () =>
		queryClient.invalidateQueries({ queryKey: queryKeys.reports() });

	return {
		date,
		refreshReports,
		report,
		reportDate,
		setDate,
	};
}
