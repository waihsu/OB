import { Loader2, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BetLimitConfig, BetNumberLimitConfig } from "@/entities/operations/types";
import { formatAmount, formatDateTime, getErrorMessage } from "../utils/limit-formatters";
import { useAdminI18n } from "@/app/admin-i18n";

export function PerNumberLimitsTable({
	canManage,
	disableError,
	disableNumberLimit,
	editLimit,
	globalLimit,
	isDisabling,
	isSaving,
	isLoading,
	limits,
	loadError,
	numberLength,
}: {
	canManage: boolean;
	disableError?: unknown;
	disableNumberLimit: (number: string) => void;
	editLimit: (limit: BetNumberLimitConfig) => void;
	globalLimit: BetLimitConfig;
	isDisabling: boolean;
	isSaving: boolean;
	isLoading: boolean;
	limits: BetNumberLimitConfig[] | undefined;
	loadError?: unknown;
	numberLength: 2 | 3;
}) {
	const { t } = useAdminI18n();
	return (
		<>
			<div className="overflow-x-auto">
				<table className="w-full min-w-[860px] text-left text-sm">
					<thead className="border-b border-white/10 text-xs uppercase text-muted-foreground">
						<tr>
							<th className="px-4 py-3 font-medium">{t("Number")}</th>
							<th className="px-4 py-3 font-medium">{t("Status")}</th>
							<th className="px-4 py-3 font-medium">{t("One-time limit")}</th>
							<th className="px-4 py-3 font-medium">{t("Per-draw total limit")}</th>
							<th className="px-4 py-3 font-medium">{t("Peak open draw stake")}</th>
							<th className="px-4 py-3 font-medium">{t("Updated")}</th>
							<th className="px-4 py-3 text-right font-medium">{t("Actions")}</th>
						</tr>
					</thead>
					<tbody className="divide-y divide-white/10">
						{limits?.map((limit) => {
							const totalLimit =
								limit.perNumberCap ?? globalLimit.perNumberCap;
							const pendingStake = limit.openPendingStake ?? 0;
							const usage = totalLimit
								? Math.min(100, Math.round((pendingStake / totalLimit) * 100))
								: 0;

							return (
								<tr
									className="hover:bg-white/[0.03]"
									key={limit.id ?? limit.number}
								>
									<td className="px-4 py-3">
										<div className="flex size-10 items-center justify-center rounded-sm border border-emerald-300/25 bg-emerald-300/10 font-mono text-base font-semibold text-emerald-100">
											{limit.number}
										</div>
									</td>
									<td className="px-4 py-3">
										<span
											className={`rounded-full px-2 py-1 text-xs font-semibold ${
												limit.isBlocked
													? "bg-rose-300/15 text-rose-100"
													: "bg-emerald-300/15 text-emerald-100"
											}`}
										>
										{t(limit.isBlocked ? "Blocked" : "Limited")}
										</span>
									</td>
									<td className="ops-value px-4 py-3">
										{limit.isBlocked
											? "-"
											: limit.maxBet
												? formatAmount(limit.maxBet)
												: t("Default")}
									</td>
									<td className="ops-value px-4 py-3">
										{limit.isBlocked
											? "-"
											: limit.perNumberCap
												? formatAmount(limit.perNumberCap)
												: t("Default")}
									</td>
									<td className="px-4 py-3">
										<div className="min-w-[150px]">
											<div className="flex items-center justify-between gap-3">
												<span className="ops-value">
													{formatAmount(pendingStake)}
												</span>
												<span className="text-xs text-muted-foreground">
													{usage}%
												</span>
											</div>
											<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
												<div
													className={`h-full rounded-full ${
														usage >= 90
															? "bg-rose-300"
															: usage >= 70
																? "bg-amber-300"
																: "bg-emerald-300"
													}`}
													style={{ width: `${usage}%` }}
												/>
											</div>
										</div>
									</td>
									<td className="px-4 py-3 text-muted-foreground">
										{formatDateTime(limit.updatedAt)}
									</td>
									<td className="px-4 py-3">
										<div className="flex justify-end gap-2">
											<Button
												disabled={!canManage || isSaving}
												onClick={() => editLimit(limit)}
												size="sm"
												type="button"
												variant="outline"
											>
												<Pencil className="size-4" />
								<span>{t("Edit")}</span>
											</Button>
											<Button
												disabled={!canManage || isDisabling}
												onClick={() => {
													if (
														window.confirm(
										t("Disable {{number}} limit? It will use global limits again.", { number: limit.number }),
														)
													) {
														disableNumberLimit(limit.number);
													}
												}}
												size="sm"
												type="button"
												variant="outline"
											>
												<Trash2 className="size-4" />
								<span>{t("Disable")}</span>
											</Button>
										</div>
									</td>
								</tr>
							);
						})}
					</tbody>
				</table>
			</div>

			{isLoading ? (
				<div className="flex items-center gap-2 px-4 py-4 text-sm text-muted-foreground">
					<Loader2 className="size-4 animate-spin" />
					<span>{t("Loading number limits")}</span>
				</div>
			) : null}

			{limits?.length === 0 ? (
				<div className="px-4 py-6 text-sm text-muted-foreground">
					{t("No {{game}} number limits yet. All numbers currently use global limits.", { game: numberLength === 3 ? "3D" : "2D" })}
				</div>
			) : null}

			{loadError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(loadError)}
				</div>
			) : null}

			{disableError ? (
				<div className="border-t border-white/10 px-4 py-3 text-sm text-destructive">
					{getErrorMessage(disableError)}
				</div>
			) : null}
		</>
	);
}
