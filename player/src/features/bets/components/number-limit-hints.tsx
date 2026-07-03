import { AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LimitProgressBar } from "./limit-progress-bar";
import { BettingSkeleton } from "./skeletons";
import type { SelectedNumberLimitInfo } from "../types";
import { formatAmount } from "../utils/bet-formatters";

export function NumberLimitHints({
	amount,
	limits,
	warnings,
}: {
	amount: number;
	limits: SelectedNumberLimitInfo[];
	warnings: string[];
}) {
	const { t } = useTranslation();

	if (limits.length === 0) {
		return null;
	}

	return (
		<div className="space-y-2">
			<div className="grid gap-2">
				{limits.map((limit) => {
					const usage = limit.effectivePerNumberCap
						? Math.min(
								100,
								Math.round(
									(limit.pendingStake / limit.effectivePerNumberCap) * 100,
								),
							)
						: 0;
					const isAmountOverMax = amount > limit.effectiveMaxBet;
					const isAmountOverRemaining = amount > limit.remainingStake;
					const severity =
						limit.isBlocked || isAmountOverMax || isAmountOverRemaining
							? "blocked"
							: usage >= 75
								? "warning"
								: "ok";
					const StatusIcon = severity === "ok" ? ShieldCheck : AlertTriangle;

					return (
						<div
							className={[
								"rounded-lg border px-3 py-3 text-sm",
								severity === "blocked"
									? "border-amber-300/30 bg-amber-300/12 text-amber-100"
									: "border-white/10 bg-white/5 text-muted-foreground",
							].join(" ")}
							key={limit.number}
						>
							<div className="flex items-center justify-between gap-3">
								<div className="flex items-center gap-2">
									<span className="font-mono text-base font-semibold text-foreground">
										{limit.number}
									</span>
									{limit.isCustom ? (
										<span
											className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
												limit.isBlocked
													? "bg-rose-300/15 text-rose-100"
													: "bg-emerald-300/15 text-emerald-100"
											}`}
										>
											{limit.isBlocked
												? t("bets.limits.closed")
												: t("bets.limits.limit")}
										</span>
									) : null}
								</div>
								<div className="flex items-center gap-1.5 text-xs">
									{limit.isLoading ? (
										<Loader2 className="size-3.5 animate-spin" />
									) : (
										<StatusIcon className="size-3.5" />
									)}
									<span>
										{limit.isLoading
											? t("bets.limits.checking")
											: t("bets.limits.used", { usage })}
									</span>
								</div>
							</div>
							<div className="mt-3">
								{limit.isLoading ? (
									<BettingSkeleton className="h-2 w-full" />
								) : (
									<LimitProgressBar
										label={t("bets.limits.limitUsage", {
											number: limit.number,
										})}
										severity={severity}
										value={usage}
									/>
								)}
							</div>
							<div className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
								<div>
									{t("bets.limits.oneTimeMax")}{" "}
									{limit.isBlocked
										? t("bets.limits.closed")
										: formatAmount(limit.effectiveMaxBet)}
								</div>
								<div>
									{t("bets.limits.remaining", {
										amount: formatAmount(limit.remainingStake),
									})}
								</div>
							</div>
						</div>
					);
				})}
			</div>

			{warnings.length > 0 ? (
				<div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
					{warnings[0]}
				</div>
			) : null}
		</div>
	);
}
