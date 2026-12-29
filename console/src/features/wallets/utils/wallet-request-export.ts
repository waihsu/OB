import type { WalletRequest } from "@/entities/operations/types";
import { downloadCsv } from "@/shared/export/csv";

const walletRequestCsvHeaders = [
	"id",
	"userId",
	"userName",
	"userEmail",
	"type",
	"amount",
	"paymentMethod",
	"paymentAccountId",
	"paymentAccountName",
	"paymentPhone",
	"senderAccountName",
	"senderPhone",
	"paymentProofUrl",
	"paymentReference",
	"status",
	"createdAt",
	"reviewedAt",
	"reviewedByUserId",
	"note",
	"reviewNote",
];

export const exportWalletRequestsCsv = (rows: WalletRequest[]) => {
	downloadCsv(
		"wallet-requests.csv",
		walletRequestCsvHeaders,
		rows.map((request) => [
			request.id,
			request.userId,
			request.userName,
			request.userEmail,
			request.type,
			request.amount,
			request.paymentMethod,
			request.paymentAccountId,
			request.paymentAccountName,
			request.paymentPhone,
			request.senderAccountName,
			request.senderPhone,
			request.paymentProofUrl,
			request.paymentReference,
			request.status,
			request.createdAt,
			request.reviewedAt,
			request.reviewedByUserId,
			request.note,
			request.reviewNote,
		]),
	);
};
