import { Link } from "@tanstack/react-router";
import { ArrowRight, Receipt, Wallet, WalletCards } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SummaryTile } from "./summary-tile";
import { formatAmount } from "../utils/home-formatters";

export function BalanceHero({
	openDrawCount,
	pendingBetCount,
	walletBalance,
	wonBetCount,
}: {
	openDrawCount: number;
	pendingBetCount: number;
	walletBalance: number | null | undefined;
	wonBetCount: number;
}) {
	return (
		<section className="premium-hero home-balance-hero p-4 sm:p-6 xl:p-7">
			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_260px] lg:items-end">
				<div className="min-w-0">
					<div className="flex items-center gap-2 text-sm font-semibold text-white/72">
						<Wallet className="size-4 text-emerald-200" />
						<span>Available balance</span>
					</div>
					<div className="home-balance-amount numeric mt-3 font-semibold">
						{formatAmount(walletBalance)}
					</div>
					<p className="mt-3 max-w-xl text-sm font-medium text-white/58">
						Your 2D / 3D market desk is ready. Pick a round, enter numbers, and review the stake before submit.
					</p>

					<div className="mt-5 grid gap-2 sm:grid-cols-[minmax(0,220px)_minmax(0,150px)]">
						<Button asChild className="h-12 min-w-0 justify-center">
							<Link to="/bet">
								<Receipt className="size-4" />
								<span>Place bet</span>
								<ArrowRight className="size-4" />
							</Link>
						</Button>
						<Button
							asChild
							className="h-12 min-w-12 border-white/15 bg-white/8 px-3 text-white hover:bg-white/12 sm:min-w-36"
							variant="outline"
						>
							<Link to="/wallet">
								<WalletCards className="size-4" />
								<span className="hidden sm:inline">Wallet</span>
							</Link>
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
					<SummaryTile label="Open markets" value={String(openDrawCount)} />
					<SummaryTile label="Pending slips" value={String(pendingBetCount)} />
					<SummaryTile label="Won tickets" value={String(wonBetCount)} />
				</div>
			</div>
		</section>
	);
}
