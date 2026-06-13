import type { WalletRequestStatus, WalletRequestType } from "@/entities/operations/types";
import {
	walletRequestStatusClass,
	walletRequestTypeClass,
} from "../utils/wallet-status";

export function StatusBadge({ status }: { status: WalletRequestStatus }) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${walletRequestStatusClass(status)}`}
		>
			{status}
		</span>
	);
}

export function TypeBadge({ type }: { type: WalletRequestType }) {
	return (
		<span
			className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${walletRequestTypeClass(type)}`}
		>
			{type}
		</span>
	);
}
