import { CalendarDays, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportSection } from "./components/report-section";
import { useDailyReportPage } from "./hooks/use-daily-report-page";
import { getErrorMessage } from "./utils/report-formatters";

export function DailyReportPage() {
	const { date, refreshReports, report, reportDate, setDate } =
		useDailyReportPage();

	return (
		<div className="space-y-4">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<div className="ops-eyebrow">Reporting</div>
						<h2 className="ops-title mt-1 font-semibold">Daily report</h2>
						<p className="mt-1 text-sm text-muted-foreground">
							Stake, payout, cash movement, and draw operations for one business
							day.
						</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<label className="flex h-9 items-center gap-2 rounded-sm border border-white/10 bg-black/25 px-3 text-sm shadow-xs">
							<CalendarDays className="size-4 text-sky-200" />
							<input
								className="bg-transparent outline-none"
								onChange={(event) => setDate(event.target.value)}
								type="date"
								value={date}
							/>
						</label>
						<Button
							onClick={() => void refreshReports()}
							type="button"
							variant="outline"
						>
							<RefreshCcw className="size-4" />
							<span>Refresh</span>
						</Button>
					</div>
				</div>
			</section>

			{report.isPending ? (
				<div className="flex items-center gap-2 rounded-md border bg-card p-4 text-sm text-muted-foreground">
					<RefreshCcw className="size-4 animate-spin" />
					<span>Loading report</span>
				</div>
			) : report.isError ? (
				<div className="rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(report.error)}
				</div>
			) : (
				<ReportSection date={reportDate} report={report.data} />
			)}
		</div>
	);
}
