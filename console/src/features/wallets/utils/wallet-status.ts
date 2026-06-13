import type {
	WalletRequestStatus,
	WalletRequestType,
} from "@/entities/operations/types";

export const walletRequestStatusClass = (status: WalletRequestStatus) => {
	switch (status) {
		case "approved":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "cancelled":
		case "rejected":
			return "bg-rose-50 text-rose-700 ring-rose-600/20";
		case "pending":
			return "bg-amber-50 text-amber-700 ring-amber-600/20";
	}
};

export const walletRequestTypeClass = (type: WalletRequestType) => {
	switch (type) {
		case "deposit":
			return "bg-emerald-50 text-emerald-700 ring-emerald-600/20";
		case "withdrawal":
			return "bg-sky-50 text-sky-700 ring-sky-600/20";
	}
};
