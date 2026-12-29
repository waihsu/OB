import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import type { BetFilters, BetStatus } from "@/entities/operations/types";

export function BetFiltersForm({
	filters,
	onChange,
}: {
	filters: BetFilters;
	onChange: (filters: BetFilters) => void;
}) {
	const [draft, setDraft] = useState({
		drawId: filters.drawId ?? "",
		number: filters.number ?? "",
		status: filters.status ?? "",
		userId: filters.userId ?? "",
	});

	useEffect(() => {
		setDraft({
			drawId: filters.drawId ?? "",
			number: filters.number ?? "",
			status: filters.status ?? "",
			userId: filters.userId ?? "",
		});
	}, [filters]);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			drawId: draft.drawId || undefined,
			number: draft.number || undefined,
			status: (draft.status || undefined) as BetStatus | undefined,
			userId: draft.userId || undefined,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_150px_120px_1fr_auto]">
				<input
					className="ops-input"
					onChange={(event) => setDraft({ ...draft, drawId: event.target.value })}
					placeholder="Filter by draw id"
					value={draft.drawId}
				/>
				<select
					className="ops-input"
					onChange={(event) => setDraft({ ...draft, status: event.target.value })}
					value={draft.status}
				>
					<option value="">Any status</option>
					<option value="pending">pending</option>
					<option value="cancelled">cancelled</option>
					<option value="won">won</option>
					<option value="lost">lost</option>
				</select>
				<input
					className="ops-input"
					onChange={(event) =>
						setDraft({
							...draft,
							number: event.target.value.replace(/\D/g, "").slice(0, 2),
						})
					}
					placeholder="Number"
					value={draft.number}
				/>
				<input
					className="ops-input"
					onChange={(event) => setDraft({ ...draft, userId: event.target.value })}
					placeholder="Filter by user id"
					value={draft.userId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}
