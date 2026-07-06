import { RefreshCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { BetStatus } from "@/entities/operations/types";
import { BetMetric } from "./bet-metric";
import { formatAmount } from "../utils/bet-formatters";

export function BetsHeader({
	dateFrom,
	dateTo,
	onClearFilters,
	onRefresh,
	onDateFromChange,
	onDateToChange,
	onStatusChange,
	pendingCount,
	status,
	totalStake,
	wonCount,
}: {
	dateFrom: string;
	dateTo: string;
	onClearFilters: () => void;
	onDateFromChange: (value: string) => void;
	onDateToChange: (value: string) => void;
	onRefresh: () => void;
	onStatusChange: (status: BetStatus | "all") => void;
	pendingCount: number;
	status: BetStatus | "all";
	totalStake: number;
	wonCount: number;
}) {
	const { t } = useTranslation();

	return (
		<section className="surface-header">
			<div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
				<div>
					<div className="section-eyebrow">{t("bets.tickets.eyebrow")}</div>
					<h2 className="text-xl font-semibold">{t("bets.tickets.title")}</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						{t("bets.tickets.description")}
					</p>
				</div>
				<div className="grid grid-cols-3 gap-2 sm:min-w-96">
					<BetMetric label={t("bets.metrics.pending")} value={formatAmount(pendingCount)} />
					<BetMetric label={t("bets.metrics.won")} value={formatAmount(wonCount)} />
					<BetMetric label={t("bets.metrics.stake")} value={formatAmount(totalStake)} />
				</div>
			</div>
			<div className="mt-4 grid gap-2 lg:grid-cols-[minmax(150px,0.8fr)_repeat(2,minmax(150px,0.8fr))_auto_auto]">
				<label className="space-y-1">
					<span className="text-xs font-medium text-muted-foreground">
						{t("bets.filters.status")}
					</span>
					<select
						className="input-premium h-10 min-w-0"
						onChange={(event) =>
							onStatusChange(event.target.value as BetStatus | "all")
						}
						value={status}
					>
						<option value="all">{t("bets.filters.all")}</option>
						<option value="pending">{t("bets.filters.pending")}</option>
						<option value="won">{t("bets.filters.won")}</option>
						<option value="lost">{t("bets.filters.lost")}</option>
						<option value="cancelled">{t("bets.filters.cancelled")}</option>
					</select>
				</label>
				<label className="space-y-1">
					<span className="text-xs font-medium text-muted-foreground">
						{t("bets.filters.from")}
					</span>
					<input
						className="input-premium h-10 min-w-0"
						onChange={(event) => onDateFromChange(event.target.value)}
						type="date"
						value={dateFrom}
					/>
				</label>
				<label className="space-y-1">
					<span className="text-xs font-medium text-muted-foreground">
						{t("bets.filters.to")}
					</span>
					<input
						className="input-premium h-10 min-w-0"
						min={dateFrom || undefined}
						onChange={(event) => onDateToChange(event.target.value)}
						type="date"
						value={dateTo}
					/>
				</label>
				<Button className="self-end" onClick={onClearFilters} type="button" variant="outline">
					{t("bets.filters.clear")}
				</Button>
				<Button className="self-end" onClick={onRefresh} type="button" variant="outline">
					<RefreshCcw className="size-4" />
					<span>{t("bets.filters.refresh")}</span>
				</Button>
			</div>
		</section>
	);
}
