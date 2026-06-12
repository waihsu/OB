import { createFileRoute } from "@tanstack/react-router";
import { AuthenticatedRoute } from "@/features/auth/authenticated-route";
import { BetsPage } from "@/features/bets/bets-page";
import type { BetStatus } from "@/entities/operations/types";

const betStatuses = ["cancelled", "lost", "pending", "won"] as const;

export const Route = createFileRoute("/bets")({
	component: BetsRoute,
	validateSearch: (
		search,
	): { drawId?: string; status?: BetStatus; userId?: string; number?: string } => {
		const status = betStatuses.includes(search.status as BetStatus)
			? (search.status as BetStatus)
			: undefined;
		const number =
			typeof search.number === "string" && /^[0-9]{1,2}$/.test(search.number)
				? search.number
				: undefined;

		return {
			drawId: typeof search.drawId === "string" ? search.drawId : undefined,
			status,
			number,
			userId: typeof search.userId === "string" ? search.userId : undefined,
		};
	},
});

function BetsRoute() {
	const search = Route.useSearch();

	return (
		<AuthenticatedRoute title="Bets">
			<BetsPage initialFilters={search} />
		</AuthenticatedRoute>
	);
}
