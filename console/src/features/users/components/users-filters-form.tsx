import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
	ProfileStatus,
	UserFilters,
	UserRole,
} from "@/entities/operations/types";

export function UsersFiltersForm({
	filters,
	onChange,
}: {
	filters: UserFilters;
	onChange: (filters: UserFilters) => void;
}) {
	const [search, setSearch] = useState(filters.search ?? "");
	const [role, setRole] = useState<UserRole | "all">(filters.role ?? "all");
	const [status, setStatus] = useState<ProfileStatus | "all">(
		filters.status ?? "all",
	);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			role: role === "all" ? undefined : role,
			search: search.trim() || undefined,
			status: status === "all" ? undefined : status,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[1fr_150px_160px_auto]">
				<input
					className="ops-input"
					onChange={(event) => setSearch(event.target.value)}
					placeholder="Search name or email"
					value={search}
				/>
				<select
					className="ops-input"
					onChange={(event) => setRole(event.target.value as UserRole | "all")}
					value={role}
				>
					<option value="all">Any role</option>
					<option value="admin">admin</option>
					<option value="operator">operator</option>
					<option value="viewer">viewer</option>
				</select>
				<select
					className="ops-input"
					onChange={(event) =>
						setStatus(event.target.value as ProfileStatus | "all")
					}
					value={status}
				>
					<option value="all">Any status</option>
					<option value="active">active</option>
					<option value="inactive">inactive</option>
					<option value="suspended">suspended</option>
				</select>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>Filter</span>
				</Button>
			</div>
		</form>
	);
}
