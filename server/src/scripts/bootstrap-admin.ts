import { and, eq } from "drizzle-orm";
import { env } from "../config/env";
import { closeDatabase, db } from "../database/postgres";
import { account, user } from "../database/schema/auth";
import { profiles, wallets } from "../database/schema/domain";
import { createId } from "../lib/ids";
import { auth } from "../modules/auth/auth";
import { hashPassword } from "../modules/auth/password";
import {
	getPaymentAccounts,
	type PaymentAccounts,
	updatePaymentAccounts,
} from "../modules/payment-account/service";

const valueFromEnv = (key: string) => Bun.env[key]?.trim() ?? process.env[key]?.trim();

const required = (key: string) => {
	const value = valueFromEnv(key);
	if (!value) throw new Error(`${key} is required.`);
	return value;
};

const paymentAccountFromEnv = (
	method: "kpay" | "wavepay",
): PaymentAccounts["accounts"][number] => {
	const prefix = method === "kpay" ? "BOOTSTRAP_KPAY" : "BOOTSTRAP_WAVEPAY";
	const providerName = method === "kpay" ? "KPay" : "WavePay";

	return {
		accountName: required(`${prefix}_ACCOUNT_NAME`),
		enabled: true,
		id: `bootstrap-${method}-main`,
		instructions:
			valueFromEnv(`${prefix}_INSTRUCTIONS`) ??
			"Transfer to this account, then upload the payment receipt for review.",
		label: valueFromEnv(`${prefix}_LABEL`) ?? `${providerName} main`,
		method,
		phone: required(`${prefix}_PHONE`),
	};
};

const email = required("BOOTSTRAP_ADMIN_EMAIL").toLowerCase();
const name = required("BOOTSTRAP_ADMIN_NAME");
const password = required("BOOTSTRAP_ADMIN_PASSWORD");
const confirmation = required("BOOTSTRAP_ADMIN_CONFIRM").toLowerCase();
const bootstrapPaymentAccounts = [
	paymentAccountFromEnv("kpay"),
	paymentAccountFromEnv("wavepay"),
];

if (password.length < 12) {
	throw new Error("BOOTSTRAP_ADMIN_PASSWORD must be at least 12 characters.");
}

if (confirmation !== email) {
	throw new Error("BOOTSTRAP_ADMIN_CONFIRM must exactly match BOOTSTRAP_ADMIN_EMAIL.");
}

try {
	const [existingUser] = await db
		.select({ id: user.id })
		.from(user)
		.where(eq(user.email, email))
		.limit(1);

	const userId = existingUser?.id ?? (await auth.api.signUpEmail({
		body: { email, name, password },
		headers: new Headers({ origin: new URL(env.BETTER_AUTH_URL).origin }),
	})).user.id;
	const now = new Date();
	const passwordHash = await hashPassword(password);

	const updatedCredentials = await db
		.update(account)
		.set({ password: passwordHash, updatedAt: now })
		.where(and(eq(account.userId, userId), eq(account.providerId, "credential")))
		.returning({ id: account.id });

	if (updatedCredentials.length === 0) {
		await db.insert(account).values({
			accountId: userId,
			createdAt: now,
			id: createId(),
			password: passwordHash,
			providerId: "credential",
			updatedAt: now,
			userId,
		});
	}

	await db
		.update(user)
		.set({ emailVerified: true, name, updatedAt: now })
		.where(eq(user.id, userId));

	await db
		.insert(profiles)
		.values({ role: "admin", status: "active", userId })
		.onConflictDoUpdate({
			set: { role: "admin", status: "active", updatedAt: now },
			target: profiles.userId,
		});

	const createdWallet = await db
		.insert(wallets)
		.values({ balance: 0, userId })
		.onConflictDoNothing()
		.returning({ userId: wallets.userId });

	const existingPaymentAccounts = await getPaymentAccounts();
	const managedPaymentAccountIds = new Set(
		bootstrapPaymentAccounts.map((paymentAccount) => paymentAccount.id),
	);
	await updatePaymentAccounts(
		{
			accounts: [
				...existingPaymentAccounts.accounts.filter(
					(paymentAccount) => !managedPaymentAccountIds.has(paymentAccount.id),
				),
				...bootstrapPaymentAccounts,
			],
		},
		{ actorUserId: userId },
	);

	console.info(JSON.stringify({
		credentialPasswordUpdated: true,
		email,
		mode: existingUser ? "updated" : "created",
		paymentAccounts: bootstrapPaymentAccounts.map((paymentAccount) => ({
			enabled: paymentAccount.enabled,
			method: paymentAccount.method,
		})),
		profile: "admin/active",
		walletCreated: createdWallet.length === 1,
	}));
} finally {
	await closeDatabase();
}
