import { eq } from "drizzle-orm";
import { closeDatabase, db } from "../database/postgres";
import { user } from "../database/schema/auth";
import { profiles, wallets } from "../database/schema/domain";
import { auth } from "../modules/auth/auth";

const adminSeed = {
	email: Bun.env.SEED_ADMIN_EMAIL ?? process.env.SEED_ADMIN_EMAIL ?? "admin@gmail.com",
	name: Bun.env.SEED_ADMIN_NAME ?? process.env.SEED_ADMIN_NAME ?? "Admin",
	password:
		Bun.env.SEED_ADMIN_PASSWORD ?? process.env.SEED_ADMIN_PASSWORD ?? "admin1234",
};

const getUserByEmail = async (email: string) => {
	const [row] = await db.select().from(user).where(eq(user.email, email)).limit(1);
	return row;
};

const ensureAdminProfile = async (userId: string) => {
	await db
		.insert(profiles)
		.values({
			role: "admin",
			status: "active",
			userId,
		})
		.onConflictDoUpdate({
			set: {
				role: "admin",
				status: "active",
				updatedAt: new Date(),
			},
			target: profiles.userId,
		});

	await db.insert(wallets).values({ userId }).onConflictDoNothing();
};

const existingAdminUser = await getUserByEmail(adminSeed.email);
let adminUserId = existingAdminUser?.id;

if (!adminUserId) {
	const result = await auth.api.signUpEmail({
		body: {
			email: adminSeed.email,
			name: adminSeed.name,
			password: adminSeed.password,
		},
		headers: new Headers({
			origin: "http://localhost:3000",
		}),
	});

	adminUserId = result.user.id;
	console.info(`Created admin auth user: ${adminSeed.email}`);
} else {
	console.info(`Admin auth user already exists: ${adminSeed.email}`);
}

await ensureAdminProfile(adminUserId);

console.info(
	JSON.stringify(
		{
			email: adminSeed.email,
			password: adminSeed.password,
			role: "admin",
			status: "active",
			userId: adminUserId,
		},
		null,
		2,
	),
);

await closeDatabase();
