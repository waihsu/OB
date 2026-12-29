import { eq } from "drizzle-orm";
import { z } from "zod";
import {
	DEFAULT_WALLET_TRANSACTION_LIMITS,
	type WalletTransactionLimits,
} from "shared";
import { db } from "../../database/postgres";
import { settings } from "../../database/schema/domain";
import { badRequest, notFound } from "../../lib/errors";
import { writeAuditLog } from "../audit/service";

const WALLET_LIMITS_KEY = "wallet_transaction_limits";

export const walletTransactionLimitsSchema = z
	.object({
		betCancelFeePercent: z.number().int().min(0).max(99),
		depositDailyMax: z.number().int().positive().max(2_147_483_647),
		depositMax: z.number().int().positive().max(2_147_483_647),
		depositMin: z.number().int().positive().max(2_147_483_647),
		withdrawalDailyMax: z.number().int().positive().max(2_147_483_647),
		withdrawalMax: z.number().int().positive().max(2_147_483_647),
		withdrawalMin: z.number().int().positive().max(2_147_483_647),
	})
	.superRefine((limits, context) => {
		if (limits.depositMax < limits.depositMin) {
			context.addIssue({
				code: "custom",
				message: "Maximum deposit must be at least the minimum deposit",
				path: ["depositMax"],
			});
		}
		if (limits.depositDailyMax < limits.depositMax) {
			context.addIssue({
				code: "custom",
				message: "Daily deposit limit must be at least the per-request limit",
				path: ["depositDailyMax"],
			});
		}
		if (limits.withdrawalMax < limits.withdrawalMin) {
			context.addIssue({
				code: "custom",
				message: "Maximum withdrawal must be at least the minimum withdrawal",
				path: ["withdrawalMax"],
			});
		}
		if (limits.withdrawalDailyMax < limits.withdrawalMax) {
			context.addIssue({
				code: "custom",
				message: "Daily withdrawal limit must be at least the per-request limit",
				path: ["withdrawalDailyMax"],
			});
		}
	});

export const getWalletTransactionLimits = async (): Promise<WalletTransactionLimits> => {
	const [row] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, WALLET_LIMITS_KEY))
		.limit(1);

	if (!row) return DEFAULT_WALLET_TRANSACTION_LIMITS;
	const parsed = walletTransactionLimitsSchema.safeParse(row.value);
	return parsed.success ? parsed.data : DEFAULT_WALLET_TRANSACTION_LIMITS;
};

export const updateWalletTransactionLimits = async (
	input: WalletTransactionLimits,
	meta: {
		actorUserId: string;
		ipAddress?: string | null;
		userAgent?: string | null;
	},
) => {
	const parsed = walletTransactionLimitsSchema.safeParse(input);
	if (!parsed.success) {
		throw badRequest("Wallet limits are invalid", { issues: parsed.error.issues });
	}

	const value = parsed.data;
	const [row] = await db
		.insert(settings)
		.values({ key: WALLET_LIMITS_KEY, value })
		.onConflictDoUpdate({
			set: { updatedAt: new Date(), value },
			target: settings.key,
		})
		.returning();

	if (!row) throw notFound("Wallet limits could not be saved");

	await writeAuditLog({
		action: "wallet_limits.update",
		actorUserId: meta.actorUserId,
		entityId: WALLET_LIMITS_KEY,
		entityType: "settings",
		ipAddress: meta.ipAddress,
		metadata: value,
		userAgent: meta.userAgent,
	});

	return value;
};
