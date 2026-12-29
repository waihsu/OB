import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
	Bar,
	BarChart,
	CartesianGrid,
	Legend,
	Line,
	LineChart,
	ResponsiveContainer,
	Tooltip,
	XAxis,
	YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { operationsApi } from "@/entities/operations/api";
import { formatAmount } from "../utils/dashboard-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

const periods = [7, 30, 90] as const;
const axisColor = "#a4b0a7";
const gridColor = "rgba(214, 232, 218, .1)";

export function FinanceTrendChart() {
	const { t } = useAdminI18n();
	const [days, setDays] = useState<(typeof periods)[number]>(30);
	const trend = useQuery({
		queryKey: ["finance-trend", days],
		queryFn: () => operationsApi.getFinanceTrend(days),
	});

	return (
		<section aria-labelledby="cashflow-title" className="ops-card overflow-hidden">
			<header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-6">
				<div>
						<h2 className="text-base font-semibold" id="cashflow-title">{t("Treasury cash flow")}</h2>
						<p className="mt-1 text-sm text-muted-foreground">{t("Approved deposits and withdrawals by Myanmar business day.")}</p>
				</div>
				<div aria-label="Chart period" className="flex gap-1.5" role="group">
					{periods.map((period) => (
						<Button
							aria-pressed={days === period}
							key={period}
							onClick={() => setDays(period)}
							size="sm"
							variant={days === period ? "default" : "outline"}
						>
							{t(`${period} days`)}
						</Button>
					))}
				</div>
			</header>

			{trend.isPending ? (
				<div aria-label={t("Loading cash flow")} className="grid gap-4 p-5 xl:grid-cols-2">
					<div className="h-64 animate-pulse rounded-lg bg-secondary/70" />
					<div className="h-64 animate-pulse rounded-lg bg-secondary/70" />
				</div>
			) : trend.isError ? (
				<div className="p-6 text-sm text-destructive" role="alert">{t("Financial trend could not be loaded.")}</div>
			) : !trend.data?.length ? (
				<div className="flex min-h-52 flex-col items-center justify-center px-5 py-10 text-center">
					<div className="text-sm font-medium">{t("No treasury activity in this period")}</div>
					<p className="mt-1 max-w-md text-sm text-muted-foreground">{t("Approved deposit and withdrawal movements will appear here.")}</p>
				</div>
			) : (
				<div className="grid gap-5 p-5 sm:p-6 xl:grid-cols-2">
					<div className="min-w-0">
						<div className="mb-3 text-sm font-medium">{t("Deposits and withdrawals")}</div>
						<div className="h-64">
							<ResponsiveContainer height="100%" width="100%">
								<BarChart data={trend.data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
									<CartesianGrid stroke={gridColor} strokeDasharray="3 5" vertical={false} />
									<XAxis axisLine={false} dataKey="date" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} />
									<YAxis axisLine={false} tick={{ fill: axisColor, fontSize: 11 }} tickFormatter={formatAmount} tickLine={false} width={72} />
									<Tooltip contentStyle={{ background: "#151e18", border: "1px solid rgba(214,232,218,.14)", borderRadius: 12, color: "#edf4ee" }} formatter={(value) => formatAmount(Number(value))} />
									<Legend />
										<Bar dataKey="deposits" fill="#35ce83" name={t("Deposits")} radius={[4, 4, 0, 0]} />
										<Bar dataKey="withdrawals" fill="#d99a73" name={t("Withdrawals")} radius={[4, 4, 0, 0]} />
								</BarChart>
							</ResponsiveContainer>
						</div>
					</div>
					<div className="min-w-0">
						<div className="mb-3 text-sm font-medium">{t("Net treasury movement")}</div>
						<div className="h-64">
							<ResponsiveContainer height="100%" width="100%">
								<LineChart data={trend.data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
									<CartesianGrid stroke={gridColor} strokeDasharray="3 5" vertical={false} />
									<XAxis axisLine={false} dataKey="date" tick={{ fill: axisColor, fontSize: 11 }} tickLine={false} />
									<YAxis axisLine={false} tick={{ fill: axisColor, fontSize: 11 }} tickFormatter={formatAmount} tickLine={false} width={72} />
									<Tooltip contentStyle={{ background: "#151e18", border: "1px solid rgba(214,232,218,.14)", borderRadius: 12, color: "#edf4ee" }} formatter={(value) => formatAmount(Number(value))} />
										<Line dataKey="netCashFlow" dot={false} name={t("Net cash flow")} stroke="#35ce83" strokeWidth={2.5} type="monotone" />
								</LineChart>
							</ResponsiveContainer>
						</div>
					</div>
				</div>
			)}
		</section>
	);
}
