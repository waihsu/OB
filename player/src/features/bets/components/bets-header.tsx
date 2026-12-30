import { ChevronDown, RefreshCcw, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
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
					<h1 className="text-xl font-semibold">{t("bets.tickets.title")}</h1>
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
			<details className="bets-filters-disclosure">
				<summary>
					<SlidersHorizontal aria-hidden="true" className="size-4" />
					<span>{t("bets.filters.refine")}</span>
					<span className="bets-filter-current">{t(`bets.filters.${status}`)}</span>
					<ChevronDown aria-hidden="true" className="bets-filter-chevron size-4" />
				</summary>
				<div className="bets-filters-content">
					<div aria-label={t("bets.filters.status")} className="bets-status-filters" role="group">
						{(["all", "pending", "won", "lost", "cancelled"] as const).map((value) => (
							<Chip
								className="bets-status-filter"
								key={value}
								onClick={() => onStatusChange(value)}
								selected={status === value}
							>
								{t(`bets.filters.${value}`)}
							</Chip>
						))}
					</div>
					<div className="bets-date-filters">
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
				</div>
			</details>
		</section>
	);
}
