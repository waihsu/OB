export type WalletTransactionLimits = {
	betCancelFeePercent: number;
	depositDailyMax: number;
	depositMax: number;
	depositMin: number;
	withdrawalDailyMax: number;
	withdrawalMax: number;
	withdrawalMin: number;
};

export const DEFAULT_WALLET_TRANSACTION_LIMITS: WalletTransactionLimits = {
	betCancelFeePercent: 0,
	depositDailyMax: 5_000_000,
	depositMax: 1_000_000,
	depositMin: 1_000,
	withdrawalDailyMax: 5_000_000,
	withdrawalMax: 1_000_000,
	withdrawalMin: 1_000,
};
