import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { RepeatedValueTarget } from "../types";
import { EmptySignal } from "./empty-signal";

export function RepeatedValues({
	empty,
	rows,
	title,
	to,
}: {
	empty: string;
	rows: [string, number][];
	title: string;
	to: RepeatedValueTarget;
}) {
	if (rows.length === 0) {
		return <EmptySignal>{empty}</EmptySignal>;
	}

	return (
		<div className="space-y-2">
			{rows.map(([value, count]) => (
				<div
					className="rounded-sm border border-amber-300/20 bg-amber-300/8 px-3 py-3"
					key={value}
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="truncate font-semibold">{value}</div>
							<div className="mt-1 text-xs text-muted-foreground">{title}</div>
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<div className="rounded-md bg-amber-50 px-2 py-1 text-sm font-medium text-amber-700 ring-1 ring-inset ring-amber-600/20">
								{count} hits
							</div>
							<Button asChild size="sm" variant="outline">
								<Link
									search={
										to === "reference"
											? { paymentReference: value, requestStatus: "pending" }
											: { requestStatus: "pending", userId: value }
									}
									to="/wallets"
								>
									Review
								</Link>
							</Button>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}
