import { File, UploadType } from "expo-file-system";
import { ApiError, parsePlayerApiResponse, playerApiFetch, playerApiHeaders, playerApiUrl } from "@/lib/api";
import type {
	CreateWalletRequestInput,
	LedgerEntry,
	PaymentAccount,
	WalletDashboard,
	WalletOverview,
	WalletProofUpload,
	WalletRequest,
} from "../types/wallet.types";

export const loadWalletOverview = async (
	dashboardRequest: () => Promise<WalletDashboard>,
): Promise<WalletOverview> => {
	const [dashboard, paymentAccounts, requests, ledger] = await Promise.all([
		dashboardRequest(),
		playerApiFetch<{ accounts: PaymentAccount[] }>("/player/payment-accounts"),
		playerApiFetch<WalletRequest[]>("/player/wallet-requests?limit=12"),
		playerApiFetch<LedgerEntry[]>("/player/ledger?limit=12"),
	]);

	return { accounts: paymentAccounts.accounts, dashboard, ledger, requests };
};

export const walletHistoryPageSize = 20;

export type WalletHistoryPage<T> = {
	hasMore: boolean;
	items: T[];
	nextOffset?: number;
};

const toHistoryPage = <T,>(rows: T[], offset: number): WalletHistoryPage<T> => {
	const hasMore = rows.length > walletHistoryPageSize;

	return {
		hasMore,
		items: rows.slice(0, walletHistoryPageSize),
		nextOffset: hasMore ? offset + walletHistoryPageSize : undefined,
	};
};

export const loadWalletRequestsPage = async (offset = 0) =>
	toHistoryPage(
		await playerApiFetch<WalletRequest[]>(`/player/wallet-requests?limit=${walletHistoryPageSize + 1}&offset=${offset}`),
		offset,
	);

export const loadWalletLedgerPage = async (offset = 0) =>
	toHistoryPage(
		await playerApiFetch<LedgerEntry[]>(`/player/ledger?limit=${walletHistoryPageSize + 1}&offset=${offset}`),
		offset,
	);

export type WalletProofUploadInput = {
	mimeType: string;
	uri: string;
};

/**
 * Uses Expo's native upload task instead of React Native's JS Blob/FormData
 * implementation. This keeps the receipt as a file URI until Android creates
 * the multipart request, avoiding ArrayBuffer-to-Blob conversion failures.
 */
export const uploadWalletProof = async ({ mimeType, uri }: WalletProofUploadInput) => {
	const receipt = new File(uri);
	let response;

	try {
		response = await receipt.upload(playerApiUrl("/player/wallet-proof"), {
			fieldName: "file",
			headers: playerApiHeaders(),
			httpMethod: "POST",
			mimeType,
			uploadType: UploadType.MULTIPART,
		});
	} catch {
		throw new ApiError("Cannot upload the receipt. Check your connection and try again.", 0);
	}

	return parsePlayerApiResponse<WalletProofUpload>(response.status, response.body);
};

export const createWalletRequest = (input: CreateWalletRequestInput) =>
	playerApiFetch<WalletRequest>("/player/wallet-requests", {
		body: JSON.stringify(input),
		method: "POST",
	});

export const cancelWalletRequest = (requestId: string) =>
	playerApiFetch(`/player/wallet-requests/${requestId}/cancel`, { method: "POST" });
