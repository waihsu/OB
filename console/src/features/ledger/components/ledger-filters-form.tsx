import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { LedgerFilters } from "@/entities/operations/types";

export function LedgerFiltersForm({
	filters,
	onChange,
}: {
	filters: LedgerFilters;
	onChange: (filters: LedgerFilters) => void;
}) {
	const [userId, setUserId] = useState(filters.userId ?? "");

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({ userId: userId || undefined });
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_auto]">
				<input
					className="ops-input"
					onChange={(event) => setUserId(event.target.value)}
					placeholder="Filter by user id"
					value={userId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}
