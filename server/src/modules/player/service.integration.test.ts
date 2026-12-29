import { describe, expect } from "bun:test";
import { and, eq } from "drizzle-orm";
import {
	createTestUser,
	expectRejectsWithMessage,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";
import { hashPassword, verifyPassword } from "../auth/password";
import {
	changePlayerPassword,
	getPlayerSecuritySummary,
	listPlayerSessions,
	revokeOtherPlayerSessions,
	updatePlayerProfile,
} from "./service";

describe("player service integration", () => {
	integrationTest("updates player profile details and writes an audit log", async () => {
		const { authSchema, db, domainSchema } = await loadIntegrationDb();
		const player = await createTestUser("player-profile-settings");

		const updated = await updatePlayerProfile(
			player.id,
			{ name: "Updated Player" },
			{ ipAddress: "127.0.0.1", userAgent: "bun-test" },
		);

		expect(updated.name).toBe("Updated Player");

		const [userRow] = await db
			.select()
			.from(authSchema.user)
			.where(eq(authSchema.user.id, player.id))
			.limit(1);
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "player.profile.update"));

		expect(userRow?.name).toBe("Updated Player");
		expect(auditRows).toHaveLength(1);
		expect(auditRows[0]?.actorUserId).toBe(player.id);
	});

	integrationTest("changes a player password after verifying the current password", async () => {
		const { authSchema, db, domainSchema } = await loadIntegrationDb();
		const player = await createTestUser("player-password-settings");
		const oldPasswordHash = await hashPassword("old-password-123");
		const now = new Date();

		await db.insert(authSchema.account).values({
			accountId: player.id,
			createdAt: now,
			id: "player-password-settings-account",
			password: oldPasswordHash,
			providerId: "credential",
			updatedAt: now,
			userId: player.id,
		});

		const security = await getPlayerSecuritySummary(player.id);
		expect(security.hasPassword).toBe(true);
		expect(security.linkedProviders).toContain("credential");

		await expectRejectsWithMessage(
			changePlayerPassword(player.id, {
				currentPassword: "wrong-password",
				newPassword: "new-password-123",
			}),
			"Current password is incorrect",
		);

		const result = await changePlayerPassword(
			player.id,
			{
				currentPassword: "old-password-123",
				newPassword: "new-password-123",
			},
			{ ipAddress: "127.0.0.1", userAgent: "bun-test" },
		);

		expect(result.changed).toBe(true);

		const [accountRow] = await db
			.select()
			.from(authSchema.account)
			.where(
				and(
					eq(authSchema.account.userId, player.id),
					eq(authSchema.account.providerId, "credential"),
				),
			)
			.limit(1);
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "player.password.change"));

		expect(accountRow?.password).toBeTruthy();
		expect(
			await verifyPassword({
				hash: accountRow?.password ?? "",
				password: "new-password-123",
			}),
		).toBe(true);
		expect(
			await verifyPassword({
				hash: accountRow?.password ?? "",
				password: "old-password-123",
			}),
		).toBe(false);
		expect(auditRows).toHaveLength(1);
		expect(auditRows[0]?.actorUserId).toBe(player.id);
	});

	integrationTest("lists player sessions and revokes other devices", async () => {
		const { authSchema, db, domainSchema } = await loadIntegrationDb();
		const player = await createTestUser("player-session-settings");
		const now = new Date();
		const expiresAt = new Date(now.getTime() + 86_400_000);

		await db.insert(authSchema.session).values([
			{
				createdAt: now,
				expiresAt,
				id: "player-current-session",
				ipAddress: "127.0.0.1",
				token: "player-current-session-token",
				updatedAt: now,
				userAgent: "Current browser",
				userId: player.id,
			},
			{
				createdAt: now,
				expiresAt,
				id: "player-other-session",
				ipAddress: "192.0.2.10",
				token: "player-other-session-token",
				updatedAt: now,
				userAgent: "Other browser",
				userId: player.id,
			},
		]);

		const sessions = await listPlayerSessions(
			player.id,
			"player-current-session",
		);

		expect(sessions).toHaveLength(2);
		expect(sessions.find((session) => session.id === "player-current-session")?.isCurrent).toBe(true);
		expect(sessions.find((session) => session.id === "player-other-session")?.isCurrent).toBe(false);

		const result = await revokeOtherPlayerSessions(
			player.id,
			"player-current-session",
			{ ipAddress: "127.0.0.1", userAgent: "bun-test" },
		);

		expect(result.revokedCount).toBe(1);

		const remainingSessions = await db
			.select()
			.from(authSchema.session)
			.where(eq(authSchema.session.userId, player.id));
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.action, "player.sessions.revoke_other"));

		expect(remainingSessions).toHaveLength(1);
		expect(remainingSessions[0]?.id).toBe("player-current-session");
		expect(auditRows).toHaveLength(1);
		expect(auditRows[0]?.actorUserId).toBe(player.id);
	});
});
