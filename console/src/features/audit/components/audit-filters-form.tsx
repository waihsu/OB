import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AuditFilters } from "@/entities/operations/types";

export function AuditFiltersForm({
	filters,
	onChange,
}: {
	filters: AuditFilters;
	onChange: (filters: AuditFilters) => void;
}) {
	const [actorUserId, setActorUserId] = useState(filters.actorUserId ?? "");
	const [entityId, setEntityId] = useState(filters.entityId ?? "");

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			actorUserId: actorUserId || undefined,
			entityId: entityId || undefined,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
				<input
					className="ops-input"
					onChange={(event) => setActorUserId(event.target.value)}
					placeholder="Filter by actor user id"
					value={actorUserId}
				/>
				<input
					className="ops-input"
					onChange={(event) => setEntityId(event.target.value)}
					placeholder="Filter by entity id"
					value={entityId}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}
