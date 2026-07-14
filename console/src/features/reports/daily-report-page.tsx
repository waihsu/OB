import { CalendarDays, CheckCircle2, Loader2, RefreshCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ReportSection } from "./components/report-section";
import { TreasuryManager } from "./components/treasury-manager";
import { useDailyReportPage } from "./hooks/use-daily-report-page";
import { getErrorMessage } from "./utils/report-formatters";

export function DailyReportPage() {
	const [signoffNote, setSignoffNote] = useState("");
	const {
		date,
		profile,
		refreshReports,
		report,
		reportDate,
		setDate,
		signOffReport,
		signoff,
	} =
		useDailyReportPage();
	const canSignOff = profile.data?.role === "admin";
	const isSignedOff = Boolean(signoff.data);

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
				<>
					<section className="ops-card">
						<div className="flex flex-col gap-3 border-b border-white/10 px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
							<div>
								<h2 className="text-sm font-semibold">Daily close sign-off</h2>
								<p className="mt-1 text-xs text-muted-foreground">
									Save a snapshot after ledger, wallet, payout, and pending queue
									review.
								</p>
							</div>
							<div className="flex items-center gap-2 text-sm">
								{signoff.isPending ? (
									<>
										<Loader2 className="size-4 animate-spin text-muted-foreground" />
										<span className="text-muted-foreground">Checking</span>
									</>
								) : isSignedOff ? (
									<>
										<CheckCircle2 className="size-4 text-emerald-300" />
										<span className="text-emerald-200">
											Signed {new Date(signoff.data?.signedAt ?? "").toLocaleString()}
										</span>
									</>
								) : (
									<span className="text-amber-200">Not signed</span>
								)}
							</div>
						</div>

						<div className="grid gap-3 p-4 lg:grid-cols-[1fr_auto] lg:items-end">
							<label className="space-y-2">
								<span className="text-sm font-medium">Sign-off note</span>
								<input
									className="ops-input"
									disabled={!canSignOff || isSignedOff || signOffReport.isPending}
									maxLength={500}
									onChange={(event) => setSignoffNote(event.target.value)}
									placeholder="Optional daily close note"
									value={signoff.data?.note ?? signoffNote}
								/>
							</label>
							<Button
								disabled={
									!canSignOff ||
									isSignedOff ||
									signOffReport.isPending ||
									signoff.isPending
								}
								onClick={() =>
									signOffReport.mutate({
										endAt: report.data.range.endAt,
										note: signoffNote,
										reportDate,
										startAt: report.data.range.startAt,
									})
								}
								type="button"
							>
								{signOffReport.isPending ? (
									<Loader2 className="size-4 animate-spin" />
								) : (
									<CheckCircle2 className="size-4" />
								)}
								<span>Sign off</span>
							</Button>
							{!canSignOff ? (
								<div className="text-xs text-muted-foreground lg:col-span-2">
									Admin role required to sign off daily reports.
								</div>
							) : null}
							{signOffReport.isError ? (
								<div className="text-sm text-destructive lg:col-span-2">
									{getErrorMessage(signOffReport.error)}
								</div>
							) : null}
						</div>
					</section>

					<ReportSection
						date={reportDate}
						report={report.data}
						snapshot={signoff.data?.snapshot}
					/>
					<TreasuryManager />
				</>
			)}
		</div>
	);
}
