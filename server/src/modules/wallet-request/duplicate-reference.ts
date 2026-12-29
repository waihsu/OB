export const isDuplicatePaymentReferenceError = (error: unknown) =>
	typeof error === "object" &&
	error !== null &&
	"code" in error &&
	error.code === "23505" &&
	"constraint" in error &&
	error.constraint === "wallet_requests_unique_payment_reference_fingerprint_idx";
