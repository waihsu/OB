import { eq } from "drizzle-orm";
import { closeDatabase, db } from "../database/postgres";
import { user } from "../database/schema/auth";
import { profiles, wallets } from "../database/schema/domain";
import { placeBet } from "../modules/bet/service";
import { closeDraw, createDraw, setDrawResult } from "../modules/draw/service";
import { signOffDailyReport } from "../modules/report/commands";
import { settleDraw } from "../modules/settlement/service";
import { listLedgerEntries } from "../modules/wallet/service";
import { listAuditLogs } from "../modules/audit/service";
import {
	createWalletRequest,
	reviewWalletRequest,
} from "../modules/wallet-request/commands";

if ((Bun.env.SMOKE_CONFIRM ?? process.env.SMOKE_CONFIRM) !== "1") {
	throw new Error("Set SMOKE_CONFIRM=1 to run the admin smoke flow");
}

const now = new Date();
const suffix = now.getTime();
const adminId = `smoke-admin-${suffix}`;
const playerId = `smoke-player-${suffix}`;
const smokeReportStart = new Date(
	Date.UTC(2090, 0, 1 + (suffix % 3650)),
);
const smokeReportEnd = new Date(smokeReportStart.getTime() + 86_400_000);
const smokeReportDate = smokeReportStart.toISOString().slice(0, 10);

const insertUser = async (id: string) => {
	await db.insert(user).values({
		createdAt: now,
		email: `${id}@smoke.local`,
		emailVerified: true,
		id,
		name: id,
		updatedAt: now,
	});
};

await insertUser(adminId);
await insertUser(playerId);

await db.insert(profiles).values({
	role: "admin",
	status: "active",
	userId: adminId,
});

const meta = {
	actorUserId: adminId,
	ipAddress: "127.0.0.1",
	userAgent: "smoke-admin-flow",
};

const walletRequest = await createWalletRequest(
	{
		amount: 10_000,
		note: "Smoke test deposit",
		paymentAccountName: "Smoke Player",
		paymentMethod: "cash",
		type: "deposit",
		userId: playerId,
	},
	{
		actorUserId: playerId,
		ipAddress: "127.0.0.1",
		userAgent: "smoke-admin-flow",
	},
);

const walletRequestReview = await reviewWalletRequest(
	walletRequest.id,
	{
		decision: "approve",
		reviewNote: "Smoke test approval",
	},
	meta,
);

const draw = await createDraw(
	{
		closeAt: new Date(now.getTime() + 60_000),
		name: `Smoke draw ${suffix}`,
		openAt: now,
		status: "open",
	},
	meta,
);

const bet = await placeBet(
	{
		amount: 1_000,
		drawId: draw.id,
		number: "42",
		odds: 80,
		userId: playerId,
	},
	meta,
);

await closeDraw(draw.id, meta);
await setDrawResult(draw.id, "42", meta);
const settlement = await settleDraw(draw.id, meta);
const reportSignoff = await signOffDailyReport(
	{
		endAt: smokeReportEnd,
		note: "Smoke test daily close",
		reportDate: smokeReportDate,
		startAt: smokeReportStart,
	},
	meta,
);
const ledger = await listLedgerEntries({ userId: playerId });
const audits = await listAuditLogs({ entityId: draw.id });
const walletRequestAudits = await listAuditLogs({ entityId: walletRequest.id });
const reportSignoffAudits = await listAuditLogs({ entityId: smokeReportDate });

const [playerWallet] = await db
	.select()
	.from(wallets)
	.where(eq(wallets.userId, playerId))
	.limit(1);

if (!playerWallet) {
	throw new Error("Smoke flow failed: player wallet was not created");
}

if (reportSignoffAudits.length === 0) {
	throw new Error("Smoke flow failed: daily report sign-off audit was not recorded");
}

console.info(
	JSON.stringify(
		{
			adminId,
			auditCountForDraw: audits.length,
			auditCountForWalletRequest: walletRequestAudits.length,
			betId: bet.bet?.id,
			drawId: draw.id,
			ledgerCountForPlayer: ledger.length,
			playerId,
			playerWalletBalance: playerWallet?.balance,
			reportSignoff: {
				auditCount: reportSignoffAudits.length,
				reportDate: reportSignoff.reportDate,
				signedByUserId: reportSignoff.signedByUserId,
			},
			settlement,
			walletRequestId: walletRequest.id,
			walletRequestReview,
		},
		null,
		2,
	),
);

await closeDatabase();
