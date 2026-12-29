import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type {
	WalletRequestFilters,
	WalletRequestStatus,
	WalletRequestType,
} from "@/entities/operations/types";
import { useAdminI18n } from "@/app/admin-i18n";

export function WalletRequestFiltersForm({
	filters,
	onChange,
}: {
	filters: WalletRequestFilters;
	onChange: (filters: WalletRequestFilters) => void;
}) {
	const { t } = useAdminI18n();
	const [userId, setUserId] = useState(filters.userId ?? "");
	const [paymentReference, setPaymentReference] = useState(
		filters.paymentReference ?? "",
	);
	const [status, setStatus] = useState<WalletRequestStatus | "all">(
		filters.status ?? "pending",
	);
	const [type, setType] = useState<WalletRequestType | "all">(
		filters.type ?? "all",
	);

	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault();
		onChange({
			paymentReference: paymentReference || undefined,
			status: status === "all" ? undefined : status,
			type: type === "all" ? undefined : type,
			userId: userId || undefined,
		});
	};

	return (
		<form className="ops-card p-3" onSubmit={submit}>
			<div className="grid gap-2 md:grid-cols-[150px_150px_1fr_1fr_auto]">
				<select
					className="ops-input"
					onChange={(event) =>
						setStatus(event.target.value as WalletRequestStatus | "all")
					}
					value={status}
				>
					<option value="pending">{t("Pending")}</option>
					<option value="approved">{t("Approved")}</option>
					<option value="rejected">{t("Rejected")}</option>
					<option value="cancelled">{t("Cancelled")}</option>
					<option value="all">{t("All")}</option>
				</select>
				<select
					className="ops-input"
					onChange={(event) =>
						setType(event.target.value as WalletRequestType | "all")
					}
					value={type}
				>
					<option value="all">{t("All types")}</option>
					<option value="deposit">{t("Deposit")}</option>
					<option value="withdrawal">{t("Withdrawal")}</option>
				</select>
				<input
					className="ops-input"
					onChange={(event) => setUserId(event.target.value)}
					placeholder={t("Filter requests by user id")}
					value={userId}
				/>
				<input
					className="ops-input"
					onChange={(event) => setPaymentReference(event.target.value)}
					placeholder={t("Transaction last 6")}
					value={paymentReference}
				/>
				<Button type="submit" variant="outline">
					<Search className="size-4" />
					<span>{t("Filter")}</span>
				</Button>
			</div>
		</form>
	);
}
