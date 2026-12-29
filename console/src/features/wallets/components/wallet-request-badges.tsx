import type { WalletRequestStatus, WalletRequestType } from "@/entities/operations/types";
import {
	walletRequestStatusClass,
	walletRequestTypeClass,
} from "../utils/wallet-status";
import { useAdminI18n } from "@/app/admin-i18n";

export function StatusBadge({ status }: { status: WalletRequestStatus }) {
	const { t } = useAdminI18n();
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${walletRequestStatusClass(status)}`}
		>
			{t(status)}
		</span>
	);
}

export function TypeBadge({ type }: { type: WalletRequestType }) {
	const { t } = useAdminI18n();
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${walletRequestTypeClass(type)}`}
		>
			{t(type)}
		</span>
	);
}
