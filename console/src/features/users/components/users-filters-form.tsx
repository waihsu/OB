import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
	ProfileStatus,
	UserFilters,
	UserRole,
} from "@/entities/operations/types";
import { useAdminI18n } from "@/app/admin-i18n";

export function UsersFiltersForm({
	filters,
	onChange,
}: {
	filters: UserFilters;
	onChange: (filters: UserFilters) => void;
}) {
	const { t } = useAdminI18n();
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
					placeholder={t("Search name or email")}
					value={search}
				/>
				<select
					className="ops-input"
					onChange={(event) => setRole(event.target.value as UserRole | "all")}
					value={role}
				>
					<option value="all">{t("Any role")}</option>
					<option value="admin">{t("admin")}</option>
					<option value="operator">{t("operator")}</option>
					<option value="viewer">{t("viewer")}</option>
				</select>
				<select
					className="ops-input"
					onChange={(event) =>
						setStatus(event.target.value as ProfileStatus | "all")
					}
					value={status}
				>
					<option value="all">{t("Any status")}</option>
					<option value="active">{t("active")}</option>
					<option value="inactive">{t("inactive")}</option>
					<option value="suspended">{t("suspended")}</option>
				</select>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>{t("Filter")}</span>
				</Button>
			</div>
		</form>
	);
}
