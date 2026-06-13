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
		<section className="premium-hero home-balance-hero p-5 sm:p-6">
			<div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.52fr)] lg:items-end">
				<div className="min-w-0">
					<div className="flex items-center gap-2 text-sm font-medium text-white/70">
						<Wallet className="size-4 text-emerald-200" />
						<span>Available balance</span>
					</div>
					<div className="home-balance-amount type-display numeric mt-2 font-semibold">
						{formatAmount(walletBalance)}
					</div>
					<div className="mt-4 flex flex-col gap-3 sm:flex-row">
						<Button asChild className="h-12 w-full sm:w-auto">
							<Link to="/bet">
								<Receipt className="size-4" />
								<span>Place bet</span>
								<ArrowRight className="size-4" />
							</Link>
						</Button>
						<Button
							asChild
							className="h-12 w-full border-white/15 bg-white/8 text-white hover:bg-white/12 sm:w-auto"
							variant="outline"
						>
							<Link to="/wallet">
								<WalletCards className="size-4" />
								<span>Wallet</span>
							</Link>
						</Button>
					</div>
				</div>

				<div className="grid gap-2 sm:grid-cols-3">
					<SummaryTile label="Live" value={String(openDrawCount)} />
					<SummaryTile label="Pending" value={String(pendingBetCount)} />
					<SummaryTile label="Won" value={String(wonBetCount)} />
				</div>
			</div>
		</section>
	);
}
