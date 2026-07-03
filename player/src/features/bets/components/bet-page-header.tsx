import { Clock3, Receipt, Wallet } from "lucide-react";
import type { PlayerProfile } from "@/entities/operations/types";
import { StakeCounter } from "./stake-counter";

export function BetPageHeader({
	openDrawCount,
	pendingBetCount,
	player,
}: {
	openDrawCount: number;
	pendingBetCount: number;
	player?: PlayerProfile;
}) {
	return (
		<section className="surface-header">
			<div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
				<div className="max-w-2xl">
					<div className="section-eyebrow">Bet workstation</div>
					<h1 className="type-title mt-1 font-semibold">Market ticket desk</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Select a market, build the slip, and review exposure before submit.
					</p>
				</div>
				<div className="grid grid-cols-3 gap-2 sm:min-w-96">
					<div className="metric-tile">
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<Wallet className="size-3.5" />
							<span>Balance</span>
						</div>
						<div className="type-title-sm mt-1 font-semibold text-emerald-100">
							<StakeCounter value={player?.walletBalance ?? 0} />
						</div>
					</div>
					<div className="metric-tile">
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<Clock3 className="size-3.5" />
							<span>Open</span>
						</div>
						<div className="type-title-sm mt-1 font-semibold">
							<StakeCounter format={(value) => String(value)} value={openDrawCount} />
						</div>
					</div>
					<div className="metric-tile">
						<div className="flex items-center gap-2 text-xs text-muted-foreground">
							<Receipt className="size-3.5" />
							<span>Pending</span>
						</div>
						<div className="type-title-sm mt-1 font-semibold">
							<StakeCounter format={(value) => String(value)} value={pendingBetCount} />
						</div>
					</div>
				</div>
			</div>
		</section>
	);
}
