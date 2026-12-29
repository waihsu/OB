import { AlertTriangle } from "lucide-react";

export function ErrorState({ message }: { message: string }) {
	return (
		<div className="flex items-center gap-2 rounded-md border border-amber-300/30 bg-amber-300/12 px-3 py-2 text-sm text-amber-100">
			<AlertTriangle className="size-4" />
			<span>{message}</span>
		</div>
	);
}
