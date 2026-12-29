import type {
	WalletRequestStatus,
	WalletRequestType,
} from "@/entities/operations/types";

export const walletRequestStatusClass = (status: WalletRequestStatus) => {
	switch (status) {
		case "approved":
			return "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20";
		case "cancelled":
		case "rejected":
			return "bg-rose-300/10 text-rose-100 ring-rose-300/20";
		case "pending":
			return "bg-amber-300/10 text-amber-100 ring-amber-300/20";
	}
};

export const walletRequestTypeClass = (type: WalletRequestType) => {
	switch (type) {
		case "deposit":
			return "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20";
		case "withdrawal":
			return "bg-emerald-300/10 text-emerald-100 ring-emerald-300/20";
	}
};
