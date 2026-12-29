import type { WalletRequest } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime } from "../utils/user-formatters";

export function WalletRequestRows({ rows }: { rows: WalletRequest[] }) {
	if (rows.length === 0) {
		return (
			<div className="text-sm text-muted-foreground">
				No wallet requests found.
			</div>
		);
	}

	return (
		<div className="space-y-2">
			{rows.map((request) => (
				<div
					className="border-b pb-2 last:border-b-0 last:pb-0"
					key={request.id}
				>
					<div className="flex items-center justify-between gap-4">
						<div>
							<div className="font-medium">
								{request.type} / {request.paymentMethod}
							</div>
							<div className="mt-1 text-xs text-muted-foreground">
								Last 6 {request.paymentReference ?? "-"} /{" "}
								{formatDateTime(request.createdAt)}
							</div>
							{request.paymentProofUrl ? (
								<a
									className="mt-1 block text-xs font-medium text-primary hover:underline"
									href={request.paymentProofUrl}
									rel="noreferrer"
									target="_blank"
								>
									View proof
								</a>
							) : null}
						</div>
						<div className="text-right">
							<div className="font-medium">{formatAmount(request.amount)}</div>
							<div className="mt-1">
								<StatusBadge status={request.status} />
							</div>
						</div>
					</div>
				</div>
			))}
		</div>
	);
}
