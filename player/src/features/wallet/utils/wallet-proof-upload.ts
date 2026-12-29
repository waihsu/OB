import { ApiError } from "@/shared/api/http";
import { API_BASE_URL } from "@/shared/api/config";

export type WalletProofUploadResponse = {
	key: string;
	name: string;
	url: string;
};

export const uploadWalletProof = async (file: File) => {
	const formData = new FormData();
	formData.append("file", file);

	const response = await fetch(`${API_BASE_URL}/player/wallet-proof`, {
		body: formData,
		credentials: "include",
		method: "POST",
	});
	const payload = await response.json().catch(() => null);

	if (!response.ok || !payload?.ok) {
		throw new ApiError({
			code: payload?.error?.code ?? "UPLOAD_FAILED",
			details: payload?.error?.details,
			message: payload?.error?.message ?? "Screenshot upload failed.",
			requestId: payload?.requestId,
			status: response.status,
		});
	}

	return payload.data as WalletProofUploadResponse;
};
