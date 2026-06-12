import { eq } from "drizzle-orm";
import { env } from "../config/env";
import { closeDatabase, db } from "../database/postgres";
import { user } from "../database/schema/auth";
import { profiles } from "../database/schema/domain";

const email = Bun.env.ADMIN_EMAIL ?? process.env.ADMIN_EMAIL;

if (!email) {
	throw new Error("ADMIN_EMAIL is required");
}

const [adminUser] = await db
	.select()
	.from(user)
	.where(eq(user.email, email))
	.limit(1);

if (!adminUser) {
	throw new Error(`No auth user found for ${email}`);
}

await db
	.insert(profiles)
	.values({
		role: "admin",
		status: "active",
		userId: adminUser.id,
	})
	.onConflictDoUpdate({
		set: {
			role: "admin",
			status: "active",
			updatedAt: new Date(),
		},
		target: profiles.userId,
	});

console.info(`${email} promoted to admin for ${env.APP_NAME}`);

await closeDatabase();
