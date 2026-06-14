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
			<div className="grid gap-5 xl:grid-cols-[minmax(0,0.95fr)_minmax(360px,0.62fr)] xl:items-center">
				<div className="min-w-0 space-y-5">
					<div className="flex items-start justify-between gap-3">
						<div className="min-w-0">
							<div className="flex items-center gap-2 text-sm font-semibold text-white/74">
								<Wallet className="size-4 text-emerald-200" />
								<span>Available balance</span>
							</div>
							<div className="home-balance-amount numeric mt-2 font-semibold">
								{formatAmount(walletBalance)}
							</div>
						</div>
						<Link
							aria-label="Open wallet"
							className="flex size-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition hover:bg-white/14"
							to="/wallet"
						>
							<WalletCards className="size-5" />
						</Link>
					</div>

					<div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(150px,0.28fr)]">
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

				<div className="grid grid-cols-3 gap-2 xl:gap-3">
					<SummaryTile label="Live" value={String(openDrawCount)} />
					<SummaryTile label="Pending" value={String(pendingBetCount)} />
					<SummaryTile label="Won" value={String(wonBetCount)} />
				</div>
			</div>
		</section>
	);
}
