import { CalendarDays, CheckCircle2, Loader2, RefreshCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ReportSection } from "./components/report-section";
import { TreasuryManager } from "./components/treasury-manager";
import { useDailyReportPage } from "./hooks/use-daily-report-page";
import { getErrorMessage } from "./utils/report-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function DailyReportPage() {
	const { t } = useAdminI18n();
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
		<div className="space-y-6">
			<section className="ops-card overflow-hidden">
				<div className="flex flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
					<div>
						<h2 className="ops-title mt-1 font-semibold">{t("Daily report")}</h2>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<label className="flex h-10 items-center gap-2 rounded-lg border border-border bg-secondary/55 px-3 text-sm">
							<CalendarDays aria-hidden="true" className="size-4 text-muted-foreground" />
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
							<span>{t("Refresh")}</span>
						</Button>
					</div>
				</div>
			</section>

			{report.isPending ? (
				<div aria-live="polite" className="flex items-center gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
					<RefreshCcw className="size-4 animate-spin" />
					<span>{t("Loading report")}</span>
				</div>
			) : report.isError ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
					{getErrorMessage(report.error)}
				</div>
			) : (
				<>

					<ReportSection
						date={reportDate}
						report={report.data}
						snapshot={signoff.data?.snapshot}
					/>
					<TreasuryManager />
					<section className="ops-card">
						<div className="flex flex-col gap-3 border-b border-border px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
							<div>
								<h2 className="text-sm font-semibold">{t("Daily close sign-off")}</h2>
								<p className="mt-1 text-xs text-muted-foreground">
									{t("Save a snapshot after ledger, wallet, payout, and pending queue review.")}
								</p>
							</div>
							<div className="flex items-center gap-2 text-sm">
								{signoff.isPending ? (
									<>
										<Loader2 className="size-4 animate-spin text-muted-foreground" />
										<span className="text-muted-foreground">{t("Checking")}</span>
									</>
								) : isSignedOff ? (
									<>
										<CheckCircle2 className="size-4 text-emerald-300" />
										<span className="text-emerald-200">
											{t("Signed {{date}}", { date: new Date(signoff.data?.signedAt ?? "").toLocaleString() })}
										</span>
									</>
								) : (
									<span className="text-amber-200">{t("Not signed")}</span>
								)}
							</div>
						</div>

						<div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[1fr_auto] lg:items-end">
							<label className="space-y-2">
								<span className="text-sm font-medium">{t("Sign-off note")}</span>
								<input
									className="ops-input"
									disabled={!canSignOff || isSignedOff || signOffReport.isPending}
									maxLength={500}
									onChange={(event) => setSignoffNote(event.target.value)}
									placeholder={t("Optional daily close note")}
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
								<span>{t("Sign off")}</span>
							</Button>
							{!canSignOff ? (
								<div className="text-xs text-muted-foreground lg:col-span-2">
									{t("Admin role required to sign off daily reports.")}
								</div>
							) : null}
							{signOffReport.isError ? (
								<div className="text-sm text-destructive lg:col-span-2">
									{getErrorMessage(signOffReport.error)}
								</div>
							) : null}
						</div>
					</section>
				</>
			)}
		</div>
	);
}
