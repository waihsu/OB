import { AlertTriangle, CheckCircle2, Clock3, CircleDot, XCircle } from "lucide-react";
import type { Bet, DrawStatus } from "@/entities/operations/types";
import { statusClass } from "../utils/bet-status";

const statusIcon = {
	cancelled: XCircle,
	closed: Clock3,
	draft: CircleDot,
	lost: XCircle,
	open: CheckCircle2,
	pending: Clock3,
	resulted: AlertTriangle,
	settled: CheckCircle2,
	won: CheckCircle2,
} satisfies Record<DrawStatus | Bet["status"], typeof CircleDot>;

const isClosingSoon = (closeAt?: string) => {
	if (!closeAt) {
		return false;
	}

	const remaining = Date.parse(closeAt) - Date.now();

	return remaining > 0 && remaining <= 15 * 60_000;
};

export function StatusBadge({
	closeAt,
	status,
}: {
	closeAt?: string;
	status: DrawStatus | Bet["status"];
}) {
	const Icon = statusIcon[status];
	const urgent = status === "open" && isClosingSoon(closeAt);

	return (
		<span
			className={[
				"status-pill gap-1.5 capitalize",
				statusClass[status],
				urgent ? "animate-pulse ring-amber-300/50" : "",
			].join(" ")}
			title={urgent ? "Closing soon" : status}
		>
			<Icon className="size-3.5" />
			<span>{urgent ? "closing soon" : status}</span>
		</span>
	);
}
