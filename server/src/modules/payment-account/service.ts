import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../database/postgres";
import { settings } from "../../database/schema/domain";
import { badRequest } from "../../lib/errors";
import { createId } from "../../lib/ids";
import { normalizeMyanmarPhone } from "shared";
import { writeAuditLog } from "../audit/service";
import { publishPlayerResources } from "../player/events";

const PAYMENT_ACCOUNTS_KEY = "payment_accounts";

const paymentAccountSchema = z.object({
	accountName: z.string().max(100).default(""),
	enabled: z.boolean().default(false),
	id: z.string().min(1).default(() => String(createId())),
	instructions: z.string().max(500).default(""),
	label: z.string().max(80).default(""),
	method: z.enum(["kpay", "wavepay"]),
	phone: z.string().max(30).default(""),
});

export const paymentAccountsSchema = z.object({
	accounts: z.array(paymentAccountSchema).default([]),
});

export type PaymentAccounts = z.infer<typeof paymentAccountsSchema>;

type RequestMeta = {
	actorUserId: string;
	ipAddress?: string | null;
	userAgent?: string | null;
};

const defaultPaymentAccounts: PaymentAccounts = {
	accounts: [
		{
			accountName: "",
			enabled: false,
			id: "default-kpay",
			instructions: "",
			label: "KPay",
			method: "kpay",
			phone: "",
		},
		{
			accountName: "",
			enabled: false,
			id: "default-wavepay",
			instructions: "",
			label: "WavePay",
			method: "wavepay",
			phone: "",
		},
	],
};

const normalizeLegacyAccounts = (value: unknown): PaymentAccounts => {
	if (!value || typeof value !== "object") {
		return defaultPaymentAccounts;
	}

	if ("accounts" in value) {
		return paymentAccountsSchema.parse(value);
	}

	const legacy = value as Record<string, unknown>;
	const accounts = (["kpay", "wavepay"] as const)
		.map((method) => {
			const account = legacy[method];

			if (!account || typeof account !== "object") {
				return null;
			}

			const row = account as {
				accountName?: unknown;
				enabled?: unknown;
				instructions?: unknown;
				phone?: unknown;
			};

			return {
				accountName: String(row.accountName ?? ""),
				enabled: Boolean(row.enabled),
				id: `legacy-${method}`,
				instructions: String(row.instructions ?? ""),
				label: method === "kpay" ? "KPay" : "WavePay",
				method,
				phone: String(row.phone ?? ""),
			};
		})
		.filter((account): account is PaymentAccounts["accounts"][number] =>
			Boolean(account),
		);

	return paymentAccountsSchema.parse({ accounts });
};

const normalizePaymentAccounts = (value: unknown): PaymentAccounts => {
	const parsed = normalizeLegacyAccounts(value);

	return {
		accounts: parsed.accounts.map((account) => ({
			...account,
			label: account.label || (account.method === "kpay" ? "KPay" : "WavePay"),
		})),
	};
};

export const getPaymentAccounts = async () => {
	const [row] = await db
		.select()
		.from(settings)
		.where(eq(settings.key, PAYMENT_ACCOUNTS_KEY))
		.limit(1);

	return row ? normalizePaymentAccounts(row.value) : defaultPaymentAccounts;
};

export const updatePaymentAccounts = async (
	input: PaymentAccounts,
	meta: RequestMeta,
) => {
	const value = normalizePaymentAccounts(input);
	const incompleteEnabledAccount = value.accounts.find(
		(account) =>
			account.enabled &&
			(!account.accountName.trim() || !normalizeMyanmarPhone(account.phone)),
	);
	if (incompleteEnabledAccount) {
		throw badRequest(
			"Enabled payment accounts need an account name and valid Myanmar phone number",
			{ accountId: incompleteEnabledAccount.id },
		);
	}
	const [row] = await db
		.insert(settings)
		.values({
			key: PAYMENT_ACCOUNTS_KEY,
			value,
		})
		.onConflictDoUpdate({
			set: {
				updatedAt: new Date(),
				value,
			},
			target: settings.key,
		})
		.returning();

	await writeAuditLog({
		action: "payment_accounts.update",
		actorUserId: meta.actorUserId,
		entityId: PAYMENT_ACCOUNTS_KEY,
		entityType: "settings",
		ipAddress: meta.ipAddress,
		metadata: value,
		userAgent: meta.userAgent,
	});

	publishPlayerResources(["paymentAccounts"]);

	return normalizePaymentAccounts(row?.value);
};
