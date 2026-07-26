import { eq } from "drizzle-orm";
import { describe, expect } from "bun:test";
import {
	createTestUser,
	expectRejectsWithMessage,
	integrationTest,
	loadIntegrationDb,
} from "../../test/integration-setup";

describe("draw service integration", () => {
	integrationTest("creates draws with default open status and audit rows", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { createDraw } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-create");

		const draw = await createDraw(
			{
				closeAt: new Date(now.getTime() + 60_000),
				name: "Morning draw",
				openAt: now,
			},
			{ actorUserId: "admin-draw-create" },
		);
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.entityId, draw.id));

		expect(draw.name).toBe("Morning draw");
		expect(draw.status).toBe("open");
		expect(draw.createdByUserId).toBe("admin-draw-create");
		expect(auditRows).toHaveLength(1);
		expect(auditRows[0]?.action).toBe("draw.create");
	});

	integrationTest("rejects draw creation when closeAt is before openAt", async () => {
		const { createDraw } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-invalid");

		await expectRejectsWithMessage(
			createDraw(
				{
					closeAt: now,
					name: "Invalid draw",
					openAt: new Date(now.getTime() + 60_000),
				},
				{ actorUserId: "admin-draw-invalid" },
			),
			"closeAt must be after openAt",
		);
	});

	integrationTest("closes draft draws and records the status transition", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { closeDraw, createDraw } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-close");

		const created = await createDraw(
			{
				closeAt: new Date(now.getTime() + 60_000),
				name: "Draft draw",
				openAt: now,
				status: "draft",
			},
			{ actorUserId: "admin-draw-close" },
		);
		const closed = await closeDraw(created.id, {
			actorUserId: "admin-draw-close",
		});
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.entityId, created.id));

		expect(closed?.status).toBe("closed");
		expect(auditRows.map((row) => row.action).sort()).toEqual([
			"draw.close",
			"draw.create",
		]);
	});

	integrationTest("sets a closed draw result and prevents changing it", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { closeDraw, createDraw, setDrawResult } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-result");

		const created = await createDraw(
			{
				closeAt: new Date(now.getTime() + 60_000),
				name: "Result draw",
				openAt: now,
			},
			{ actorUserId: "admin-draw-result" },
		);
		await closeDraw(created.id, { actorUserId: "admin-draw-result" });

		const resulted = await setDrawResult(created.id, "42", {
			actorUserId: "admin-draw-result",
		});
		const [storedDraw] = await db
			.select()
			.from(domainSchema.draws)
			.where(eq(domainSchema.draws.id, created.id))
			.limit(1);

		expect(resulted?.status).toBe("resulted");
		expect(resulted?.result).toBe("42");
		expect(storedDraw?.result).toBe("42");
		await expectRejectsWithMessage(
			setDrawResult(created.id, "24", { actorUserId: "admin-draw-result" }),
			"Draw result has already been set",
		);
	});

	integrationTest("rejects result entry before a draw is closed", async () => {
		const { createDraw, setDrawResult } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-result-open");

		const draw = await createDraw(
			{
				closeAt: new Date(now.getTime() + 60_000),
				name: "Open result draw",
				openAt: now,
			},
			{ actorUserId: "admin-draw-result-open" },
		);

		await expectRejectsWithMessage(
			setDrawResult(draw.id, "42", {
				actorUserId: "admin-draw-result-open",
			}),
			"Draw must be closed before setting a result",
		);
	});

	integrationTest("auto-closes open draws after their close time", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { listDraws } = await import("./queries");
		const { closeExpiredOpenDraws, createDraw } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-auto-close");

		const draw = await createDraw(
			{
				closeAt: new Date(now.getTime() - 60_000),
				name: "Expired draw",
				openAt: new Date(now.getTime() - 120_000),
			},
			{ actorUserId: "admin-draw-auto-close" },
		);

		const listedBeforeLifecycle = await listDraws({ status: "open" });
		const [beforeLifecycle] = await db
			.select()
			.from(domainSchema.draws)
			.where(eq(domainSchema.draws.id, draw.id))
			.limit(1);

		expect(beforeLifecycle?.status).toBe("open");
		expect(listedBeforeLifecycle.some((item) => item.id === draw.id)).toBe(true);

		await closeExpiredOpenDraws(now);
		const listed = await listDraws({ status: "closed" });
		const [storedDraw] = await db
			.select()
			.from(domainSchema.draws)
			.where(eq(domainSchema.draws.id, draw.id))
			.limit(1);
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.entityId, draw.id));

		expect(storedDraw?.status).toBe("closed");
		expect(listed.some((item) => item.id === draw.id)).toBe(true);
		expect(auditRows.map((row) => row.action).sort()).toEqual([
			"draw.auto_close",
			"draw.create",
		]);
	});
});
