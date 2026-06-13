import { RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Draw } from "@/entities/operations/types";
import { StatusBadge } from "./status-badge";
import { formatAmount, formatDateTime, getResultTime } from "../utils/bet-formatters";

export function DrawPickerCard({
	isBusy,
	limits,
	onRefresh,
	onSelectedDrawChange,
	openDraws,
	selectedDraw,
	selectedDrawId,
}: {
	isBusy: boolean;
	limits?: { maxBet: number; minBet: number };
	onRefresh: () => void;
	onSelectedDrawChange: (drawId: string) => void;
	openDraws: Draw[];
	selectedDraw?: Draw;
	selectedDrawId: string;
}) {
	return (
		<>
			<div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px]">
				<label className="space-y-2">
					<span className="text-sm font-medium">Open draw</span>
					<select
						className="input-premium min-w-0"
						disabled={openDraws.length === 0 || isBusy}
						onChange={(event) => onSelectedDrawChange(event.target.value)}
						value={selectedDrawId}
					>
						<option value="">Select draw</option>
						{openDraws.map((draw) => (
							<option key={draw.id} value={draw.id}>
								{draw.name} - bet closes {formatDateTime(draw.closeAt)}
							</option>
						))}
					</select>
				</label>
				<Button className="self-end" onClick={onRefresh} type="button" variant="outline">
					<RefreshCcw className="size-4" />
					<span>Refresh</span>
				</Button>
			</div>
			{selectedDraw ? (
				<div className="premium-panel mt-4 p-3 sm:p-4">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div>
							<div className="font-semibold">{selectedDraw.name}</div>
							<div className="mt-1 text-sm text-muted-foreground">
								Bet closes {formatDateTime(selectedDraw.closeAt)} · Result{" "}
								{formatDateTime(getResultTime(selectedDraw))}
							</div>
						</div>
						<div className="flex flex-wrap items-center gap-2">
							<StatusBadge status={selectedDraw.status} />
							<span className="text-sm text-muted-foreground">
								Min {formatAmount(limits?.minBet)} / Max {formatAmount(limits?.maxBet)}
							</span>
						</div>
					</div>
				</div>
			) : (
				<div className="mt-4 rounded-lg border border-amber-300/30 bg-amber-300/12 px-3 py-3 text-sm font-medium text-amber-100">
					No open draw is available right now.
				</div>
			)}
		</>
	);
}
