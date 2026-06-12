import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DEFAULT_PAGE_SIZE } from "@/shared/pagination";

export function PaginationControls({
	hasNext,
	isLoading,
	onPageChange,
	page,
	pageSize = DEFAULT_PAGE_SIZE,
}: {
	hasNext: boolean;
	isLoading?: boolean;
	onPageChange: (page: number) => void;
	page: number;
	pageSize?: number;
}) {
	const start = page * pageSize + 1;
	const end = start + pageSize - 1;

	return (
		<div className="flex flex-col gap-3 border-t px-4 py-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
			<div>
				Showing {start}-{end}
			</div>
			<div className="flex items-center gap-2">
				<Button
					disabled={page === 0 || isLoading}
					onClick={() => onPageChange(Math.max(0, page - 1))}
					size="sm"
					type="button"
					variant="outline"
				>
					<ChevronLeft className="size-4" />
					<span>Prev</span>
				</Button>
				<div className="min-w-16 text-center text-sm">Page {page + 1}</div>
				<Button
					disabled={!hasNext || isLoading}
					onClick={() => onPageChange(page + 1)}
					size="sm"
					type="button"
					variant="outline"
				>
					<span>Next</span>
					<ChevronRight className="size-4" />
				</Button>
			</div>
		</div>
	);
}
