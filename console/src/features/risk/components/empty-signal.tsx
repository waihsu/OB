import { CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";

export function EmptySignal({ children }: { children: ReactNode }) {
	return (
		<div className="flex items-start gap-3 rounded-sm border border-emerald-300/20 bg-emerald-300/8 px-3 py-3 text-sm text-emerald-100">
			<CheckCircle2 className="mt-0.5 size-4 shrink-0" />
			<div>{children}</div>
		</div>
	);
}
