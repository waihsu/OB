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
				closeAt: new Date(now.getTime() - 60_000),
				name: "Draft draw",
				openAt: new Date(now.getTime() - 120_000),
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

	integrationTest("sends a closed draw result for independent review", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { closeDraw, createDraw, setDrawResult } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-result");

		const created = await createDraw(
			{
				closeAt: new Date(now.getTime() - 60_000),
				name: "Result draw",
				openAt: new Date(now.getTime() - 120_000),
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

		expect(resulted?.status).toBe("result_pending_review");
		expect(resulted?.result).toBe("42");
		expect(storedDraw?.result).toBe("42");
		expect(storedDraw?.resultProposedByUserId).toBe("admin-draw-result");
		await expectRejectsWithMessage(
			setDrawResult(created.id, "24", { actorUserId: "admin-draw-result" }),
			"Draw must be closed before setting a result",
		);
	});

	integrationTest("rejects a manual close before the scheduled close time", async () => {
		const { closeDraw, createDraw } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-early-close");
		const draw = await createDraw(
			{
				closeAt: new Date(now.getTime() + 60_000),
				name: "Future draw",
				openAt: now,
			},
			{ actorUserId: "admin-draw-early-close" },
		);

		await expectRejectsWithMessage(
			closeDraw(draw.id, { actorUserId: "admin-draw-early-close" }),
			"Draw cannot be closed before its scheduled close time",
		);
	});

	integrationTest("requires a second operator to confirm a proposed result", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { closeDraw, confirmDrawResult, createDraw, setDrawResult } = await import("./service");
		const now = new Date();

		await createTestUser("admin-draw-proposer");
		await createTestUser("admin-draw-confirmer");
		const draw = await createDraw(
			{
				closeAt: new Date(now.getTime() - 60_000),
				name: "Reviewed result draw",
				openAt: new Date(now.getTime() - 120_000),
			},
			{ actorUserId: "admin-draw-proposer" },
		);
		await closeDraw(draw.id, { actorUserId: "admin-draw-proposer" });
		await setDrawResult(draw.id, "42", { actorUserId: "admin-draw-proposer" });

		await expectRejectsWithMessage(
			confirmDrawResult(draw.id, { actorUserId: "admin-draw-proposer" }),
			"A different operator must confirm this draw result",
		);

		const confirmed = await confirmDrawResult(draw.id, {
			actorUserId: "admin-draw-confirmer",
		});
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.entityId, draw.id));

		expect(confirmed?.status).toBe("resulted");
		expect(confirmed?.resultConfirmedByUserId).toBe("admin-draw-confirmer");
		expect(auditRows.map((row) => row.action)).toContain("draw.result_confirmed");
	});

	integrationTest("serializes concurrent result proposals and confirmations", async () => {
		const { db, domainSchema } = await loadIntegrationDb();
		const { closeDraw, confirmDrawResult, createDraw, setDrawResult } = await import("./service");
		const now = new Date();
		const proposerA = "admin-draw-race-proposer-a";
		const proposerB = "admin-draw-race-proposer-b";
		const confirmerA = "admin-draw-race-confirmer-a";
		const confirmerB = "admin-draw-race-confirmer-b";
		for (const userId of [proposerA, proposerB, confirmerA, confirmerB]) {
			await createTestUser(userId);
		}
		const draw = await createDraw(
			{
				closeAt: new Date(now.getTime() - 60_000),
				name: "Concurrent result review",
				openAt: new Date(now.getTime() - 120_000),
			},
			{ actorUserId: proposerA },
		);
		await closeDraw(draw.id, { actorUserId: proposerA });

		const proposals = await Promise.allSettled([
			setDrawResult(draw.id, "42", { actorUserId: proposerA }),
			setDrawResult(draw.id, "24", { actorUserId: proposerB }),
		]);
		expect(proposals.filter((result) => result.status === "fulfilled")).toHaveLength(1);
		expect(proposals.filter((result) => result.status === "rejected")).toHaveLength(1);

		const confirmations = await Promise.allSettled([
			confirmDrawResult(draw.id, { actorUserId: confirmerA }),
			confirmDrawResult(draw.id, { actorUserId: confirmerB }),
		]);
		expect(confirmations.filter((result) => result.status === "fulfilled")).toHaveLength(1);
		expect(confirmations.filter((result) => result.status === "rejected")).toHaveLength(1);

		const [storedDraw] = await db
			.select()
			.from(domainSchema.draws)
			.where(eq(domainSchema.draws.id, draw.id))
			.limit(1);
		const auditRows = await db
			.select()
			.from(domainSchema.auditLogs)
			.where(eq(domainSchema.auditLogs.entityId, draw.id));
		expect(storedDraw?.status).toBe("resulted");
		expect(auditRows.filter((row) => row.action === "draw.result_proposed")).toHaveLength(1);
		expect(auditRows.filter((row) => row.action === "draw.result_confirmed")).toHaveLength(1);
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
