import { Link } from "@tanstack/react-router";
import type { Bet, Draw } from "@/entities/operations/types";
import { PendingTicketList } from "./pending-ticket-list";
import { RecentResults } from "./recent-results";

export function HomeSidePanels({
	drawsById,
	pendingBets,
	recentResults,
}: {
	drawsById: Map<string, Draw>;
	pendingBets: Bet[];
	recentResults: Draw[];
}) {
	return (
		<div className="space-y-4 xl:space-y-5">
			<section className="premium-card p-4 sm:p-5">
				<div className="flex items-start justify-between gap-3">
					<div>
						<div className="section-eyebrow">Tickets</div>
						<h3 className="mt-1 text-base font-semibold">Pending tickets</h3>
					</div>
					<Link
						className="text-xs font-semibold text-emerald-200 hover:text-emerald-100"
						to="/bets"
					>
						View all
					</Link>
				</div>
				<div className="mt-4">
					<PendingTicketList drawsById={drawsById} rows={pendingBets} />
				</div>
			</section>

			<section className="premium-card p-4 sm:p-5">
				<div className="flex items-start justify-between gap-3">
					<div>
						<div className="section-eyebrow">Results</div>
						<h3 className="mt-1 text-base font-semibold">Recent results</h3>
					</div>
					<Link
						className="text-xs font-semibold text-emerald-200 hover:text-emerald-100"
						to="/draws"
					>
						View all
					</Link>
				</div>
				<div className="mt-4">
					<RecentResults rows={recentResults} />
				</div>
			</section>
		</div>
	);
}
