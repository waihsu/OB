import { and, eq } from "drizzle-orm";
import { env } from "../config/env";
import { closeDatabase, db } from "../database/postgres";
import { account, user } from "../database/schema/auth";
import { profiles, wallets } from "../database/schema/domain";
import { createId } from "../lib/ids";
import { auth } from "../modules/auth/auth";
import { hashPassword } from "../modules/auth/password";

const valueFromEnv = (key: string) => Bun.env[key]?.trim() ?? process.env[key]?.trim();

const required = (key: string) => {
	const value = valueFromEnv(key);
	if (!value) throw new Error(`${key} is required.`);
	return value;
};

const email = required("BOOTSTRAP_ADMIN_EMAIL").toLowerCase();
const name = required("BOOTSTRAP_ADMIN_NAME");
const password = required("BOOTSTRAP_ADMIN_PASSWORD");
const confirmation = required("BOOTSTRAP_ADMIN_CONFIRM").toLowerCase();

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

	console.info(JSON.stringify({
		credentialPasswordUpdated: true,
		email,
		mode: existingUser ? "updated" : "created",
		profile: "admin/active",
		walletCreated: createdWallet.length === 1,
	}));
} finally {
	await closeDatabase();
}
