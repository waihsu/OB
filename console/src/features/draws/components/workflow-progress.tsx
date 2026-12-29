import type { Draw } from "@/entities/operations/types";
import { displayStatus } from "../utils/draw-status";
import { getCurrentStepIndex, getNextStepText, workflowSteps } from "../utils/draw-workflow";

export function WorkflowProgress({ draw }: { draw: Draw }) {
	const status = displayStatus(draw);
	const currentIndex = getCurrentStepIndex(status);

	if (status === "cancelled") {
		return (
			<div className="text-xs text-muted-foreground">
				This draw has been cancelled.
			</div>
		);
	}

	return (
		<div className="space-y-2">
			<div className="grid min-w-48 grid-cols-5 gap-1">
				{workflowSteps.map((step, index) => {
					const done = index < currentIndex;
					const active = index === currentIndex;

					return (
						<div
							className={[
								"h-1.5 rounded-sm",
								done || active ? "bg-secondary" : "bg-white/10",
							].join(" ")}
							key={step.label}
							title={step.label}
						/>
					);
				})}
			</div>
			<div className="text-xs text-muted-foreground">{getNextStepText(draw)}</div>
		</div>
	);
}
