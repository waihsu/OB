import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import type { WalletRequest } from "@/entities/operations/types";
import { EmptySignal } from "./empty-signal";
import { formatAmount, formatDateTime } from "../utils/risk-formatters";

export function LargeWithdrawals({ rows }: { rows: WalletRequest[] }) {
	if (rows.length === 0) {
		return <EmptySignal>No large pending withdrawals found.</EmptySignal>;
	}

	return (
		<div className="space-y-2">
			{rows.map((request) => (
				<div
					className="rounded-sm border border-rose-300/20 bg-rose-300/8 px-3 py-3"
					key={request.id}
				>
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="min-w-0">
							<div className="font-semibold">{request.userName}</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								{request.userEmail} / {request.paymentMethod}
							</div>
							<div className="mt-1 truncate text-xs text-muted-foreground">
								Last 6 {request.paymentReference ?? "-"} /{" "}
								{formatDateTime(request.createdAt)}
							</div>
							{request.paymentProofUrl ? (
								<a
									className="mt-2 inline-flex text-xs font-medium text-primary hover:underline"
									href={request.paymentProofUrl}
									rel="noreferrer"
									target="_blank"
								>
									View proof
								</a>
							) : null}
						</div>
						<div className="flex shrink-0 items-center gap-3">
							<div className="text-right">
								<div className="ops-value">{formatAmount(request.amount)}</div>
								<div className="text-xs text-muted-foreground">withdrawal</div>
							</div>
							<Button asChild size="sm" variant="outline">
								<Link
									search={{
										requestStatus: "pending",
										requestType: "withdrawal",
										userId: request.userId,
									}}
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
