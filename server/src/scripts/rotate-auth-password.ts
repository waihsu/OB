import { and, eq } from "drizzle-orm";
import { closeDatabase, db } from "../database/postgres";
import { account, user } from "../database/schema/auth";
import { hashPassword } from "../modules/auth/password";

const email =
	Bun.env.ROTATE_AUTH_EMAIL ?? Bun.env.SEED_ADMIN_EMAIL ?? "admin@gmail.com";
const password =
	Bun.env.ROTATE_AUTH_PASSWORD ?? Bun.env.SEED_ADMIN_PASSWORD ?? "admin1234";

const [targetUser] = await db
	.select({ id: user.id, email: user.email })
	.from(user)
	.where(eq(user.email, email))
	.limit(1);

if (!targetUser) {
	await closeDatabase();
	throw new Error(`No auth user found for ${email}`);
}

const passwordHash = await hashPassword(password);

const updated = await db
	.update(account)
	.set({
		password: passwordHash,
		updatedAt: new Date(),
	})
	.where(
		and(
			eq(account.userId, targetUser.id),
			eq(account.providerId, "credential"),
		),
	)
	.returning({ id: account.id });

if (updated.length === 0) {
	await closeDatabase();
	throw new Error(`No credential account found for ${email}`);
}

console.info(
	JSON.stringify({
		email: targetUser.email,
		updatedCredentialAccounts: updated.length,
	}),
);

await closeDatabase();
