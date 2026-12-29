import type { walletRequests } from "../../database/schema/domain";

export const walletRequestAuditMetadata = (
	request: typeof walletRequests.$inferSelect,
) => ({
	amount: request.amount,
	paymentAccountId: request.paymentAccountId,
	paymentAccountName: request.paymentAccountName,
	paymentMethod: request.paymentMethod,
	paymentPhone: request.paymentPhone,
	paymentProofUrl: request.paymentProofUrl,
	paymentReference: request.paymentReference,
	senderAccountName: request.senderAccountName,
	senderPhone: request.senderPhone,
	type: request.type,
	userId: request.userId,
});
