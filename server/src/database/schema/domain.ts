import { relations, sql } from "drizzle-orm";
import {
	boolean,
	index,
	integer,
	jsonb,
	pgEnum,
	pgTable,
	primaryKey,
	text,
	timestamp,
	uniqueIndex,
} from "drizzle-orm/pg-core";
import { user } from "./auth";

export const userRole = pgEnum("user_role", ["admin", "operator", "viewer"]);
export const profileStatus = pgEnum("profile_status", [
	"active",
	"inactive",
	"suspended",
]);
export const drawStatus = pgEnum("draw_status", [
	"draft",
	"open",
	"closed",
	"result_pending_review",
	"resulted",
	"settled",
	"cancelled",
]);
export const drawGameType = pgEnum("draw_game_type", ["two_d", "three_d"]);
export const betStatus = pgEnum("bet_status", [
	"pending",
	"cancelled",
	"won",
	"lost",
]);
export const ledgerEntryType = pgEnum("ledger_entry_type", [
	"manual_credit",
	"manual_debit",
	"bet_debit",
	"bet_refund",
	"settlement_credit",
]);
export const treasuryAccountType = pgEnum("treasury_account_type", [
	"cash",
	"kpay",
	"wavepay",
	"bank",
]);
export const treasuryEntryType = pgEnum("treasury_entry_type", [
	"player_deposit",
	"player_withdrawal",
	"owner_capital",
	"expense",
	"adjustment",
]);
export const walletRequestType = pgEnum("wallet_request_type", [
	"deposit",
	"withdrawal",
]);
export const walletPaymentMethod = pgEnum("wallet_payment_method", [
	"cash",
	"kpay",
	"wavepay",
]);
export const walletRequestStatus = pgEnum("wallet_request_status", [
	"pending",
	"approved",
	"rejected",
	"cancelled",
]);
export const supportChatThreadStatus = pgEnum("support_chat_thread_status", [
	"open",
	"closed",
]);
export const supportChatSenderKind = pgEnum("support_chat_sender_kind", [
	"admin",
	"player",
]);

export const pushPlatform = pgEnum("push_platform", ["android", "ios"]);

export const profiles = pgTable("profiles", {
	userId: text("user_id")
		.primaryKey()
		.references(() => user.id, { onDelete: "cascade" }),
	role: userRole("role").default("viewer").notNull(),
	status: profileStatus("status").default("inactive").notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
});

export const wallets = pgTable("wallets", {
	userId: text("user_id")
		.primaryKey()
		.references(() => user.id, { onDelete: "cascade" }),
	balance: integer("balance").default(0).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
});

export const playerPushTokens = pgTable(
	"player_push_tokens",
	{
		id: text("id").primaryKey(),
		userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
		token: text("token").notNull(),
		platform: pushPlatform("platform").notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
	},
	(table) => [
		uniqueIndex("player_push_tokens_token_unique").on(table.token),
		index("player_push_tokens_user_updated_idx").on(table.userId, table.updatedAt),
	],
);

export const draws = pgTable(
	"draws",
	{
		id: text("id").primaryKey(),
		name: text("name").notNull(),
		gameType: drawGameType("game_type").default("two_d").notNull(),
		openAt: timestamp("open_at").notNull(),
		closeAt: timestamp("close_at").notNull(),
		result: text("result"),
		status: drawStatus("status").default("draft").notNull(),
		resultProposedByUserId: text("result_proposed_by_user_id").references(
			() => user.id,
			{ onDelete: "set null" },
		),
		resultProposedAt: timestamp("result_proposed_at"),
		resultConfirmedByUserId: text("result_confirmed_by_user_id").references(
			() => user.id,
			{ onDelete: "set null" },
		),
		resultConfirmedAt: timestamp("result_confirmed_at"),
		settledAt: timestamp("settled_at"),
		createdByUserId: text("created_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("draws_status_idx").on(table.status),
		index("draws_close_at_idx").on(table.closeAt),
		index("draws_status_created_at_idx").on(table.status, table.createdAt),
	],
);

export const betLimits = pgTable(
	"bet_limits",
	{
		id: text("id").primaryKey(),
		gameType: drawGameType("game_type").default("two_d").notNull(),
		minBet: integer("min_bet").default(100).notNull(),
		maxBet: integer("max_bet").default(100_000).notNull(),
		perNumberCap: integer("per_number_cap").default(1_000_000).notNull(),
		defaultOdds: integer("default_odds").default(80).notNull(),
		isActive: boolean("is_active").default(true).notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		uniqueIndex("bet_limits_active_game_type_idx")
			.on(table.gameType)
			.where(sql`${table.isActive} = true`),
	],
);

export const betNumberLimits = pgTable("bet_number_limits", {
	id: text("id").primaryKey(),
	number: text("number").notNull(),
	maxBet: integer("max_bet"),
	perNumberCap: integer("per_number_cap"),
	isBlocked: boolean("is_blocked").default(false).notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
	index("bet_number_limits_number_idx").on(table.number),
	uniqueIndex("bet_number_limits_active_number_idx").on(table.number).where(sql`${table.isActive} = true`),
]);

export const settings = pgTable("settings", {
	key: text("key").primaryKey(),
	value: jsonb("value").notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
});

export const rateLimitBuckets = pgTable("rate_limit_buckets", {
	bucketKey: text("bucket_key").primaryKey(),
	count: integer("count").default(1).notNull(),
	resetAt: timestamp("reset_at").notNull(),
	updatedAt: timestamp("updated_at")
		.defaultNow()
		.$onUpdate(() => new Date())
		.notNull(),
});

export const dailyReportSignoffs = pgTable("daily_report_signoffs", {
	reportDate: text("report_date").primaryKey(),
	startAt: timestamp("start_at").notNull(),
	endAt: timestamp("end_at").notNull(),
	snapshot: jsonb("snapshot").notNull(),
	note: text("note"),
	signedByUserId: text("signed_by_user_id").references(() => user.id, {
		onDelete: "set null",
	}),
	signedAt: timestamp("signed_at").defaultNow().notNull(),
});

export const idempotencyKeys = pgTable(
	"idempotency_keys",
	{
		key: text("key").notNull(),
		requestHash: text("request_hash").notNull(),
		responseBody: jsonb("response_body").notNull(),
		scope: text("scope").notNull(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		primaryKey({
			columns: [table.scope, table.userId, table.key],
			name: "idempotency_keys_pk",
		}),
		index("idempotency_keys_user_created_at_idx").on(
			table.userId,
			table.createdAt,
		),
	],
);

export const bets = pgTable(
	"bets",
	{
		id: text("id").primaryKey(),
		drawId: text("draw_id")
			.notNull()
			.references(() => draws.id, { onDelete: "restrict" }),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		number: text("number").notNull(),
		amount: integer("amount").notNull(),
		odds: integer("odds").notNull(),
		payout: integer("payout").default(0).notNull(),
		status: betStatus("status").default("pending").notNull(),
		placedByUserId: text("placed_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		cancelledByUserId: text("cancelled_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		cancelledAt: timestamp("cancelled_at"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("bets_draw_id_idx").on(table.drawId),
		index("bets_user_id_idx").on(table.userId),
		index("bets_status_idx").on(table.status),
		index("bets_draw_number_status_idx").on(
			table.drawId,
			table.number,
			table.status,
		),
		index("bets_status_created_at_idx").on(table.status, table.createdAt),
		index("bets_user_created_at_idx").on(table.userId, table.createdAt),
	],
);

export const ledgerEntries = pgTable(
	"ledger_entries",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		type: ledgerEntryType("type").notNull(),
		amount: integer("amount").notNull(),
		balanceAfter: integer("balance_after").notNull(),
		referenceType: text("reference_type").notNull(),
		referenceId: text("reference_id").notNull(),
		note: text("note"),
		createdByUserId: text("created_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("ledger_entries_user_id_idx").on(table.userId),
		index("ledger_entries_reference_idx").on(
			table.referenceType,
			table.referenceId,
		),
		index("ledger_entries_type_created_at_idx").on(table.type, table.createdAt),
		index("ledger_entries_user_created_at_idx").on(
			table.userId,
			table.createdAt,
		),
		uniqueIndex("ledger_entries_reference_once_idx").on(
			table.userId,
			table.type,
			table.referenceType,
			table.referenceId,
		),
	],
);

// Treasury is the platform's real-world money, deliberately separate from
// player wallets. A positive amount increases the actual payment account.
export const treasuryAccounts = pgTable("treasury_accounts", {
	id: text("id").primaryKey(),
	label: text("label").notNull(),
	type: treasuryAccountType("type").notNull(),
	paymentAccountId: text("payment_account_id"),
	balance: integer("balance").default(0).notNull(),
	isActive: boolean("is_active").default(true).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
	uniqueIndex("treasury_accounts_payment_account_id_idx").on(table.paymentAccountId),
]);

export const treasuryEntries = pgTable("treasury_entries", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull().references(() => treasuryAccounts.id, { onDelete: "restrict" }),
	type: treasuryEntryType("type").notNull(),
	amount: integer("amount").notNull(),
	balanceAfter: integer("balance_after").notNull(),
	referenceType: text("reference_type").notNull(),
	referenceId: text("reference_id").notNull(),
	note: text("note"),
	createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
	createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
	uniqueIndex("treasury_entries_reference_once_idx").on(table.accountId, table.type, table.referenceType, table.referenceId),
	index("treasury_entries_account_created_at_idx").on(table.accountId, table.createdAt),
]);

export const treasuryReconciliations = pgTable("treasury_reconciliations", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull().references(() => treasuryAccounts.id, { onDelete: "restrict" }),
	statementBalance: integer("statement_balance").notNull(),
	systemBalance: integer("system_balance").notNull(),
	discrepancy: integer("discrepancy").notNull(),
	note: text("note"),
	recordedByUserId: text("recorded_by_user_id").references(() => user.id, { onDelete: "set null" }),
	recordedAt: timestamp("recorded_at").defaultNow().notNull(),
}, (table) => [index("treasury_reconciliations_account_recorded_at_idx").on(table.accountId, table.recordedAt)]);

export const auditLogs = pgTable(
	"audit_logs",
	{
		id: text("id").primaryKey(),
		actorUserId: text("actor_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		action: text("action").notNull(),
		entityType: text("entity_type").notNull(),
		entityId: text("entity_id").notNull(),
		metadata: jsonb("metadata"),
		ipAddress: text("ip_address"),
		userAgent: text("user_agent"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("audit_logs_actor_user_id_idx").on(table.actorUserId),
		index("audit_logs_entity_idx").on(table.entityType, table.entityId),
		index("audit_logs_action_created_at_idx").on(
			table.action,
			table.createdAt,
		),
		index("audit_logs_actor_created_at_idx").on(
			table.actorUserId,
			table.createdAt,
		),
		index("audit_logs_entity_created_at_idx").on(
			table.entityType,
			table.entityId,
			table.createdAt,
		),
	],
);

export const walletRequests = pgTable(
	"wallet_requests",
	{
		id: text("id").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		type: walletRequestType("type").notNull(),
		paymentMethod: walletPaymentMethod("payment_method")
			.default("cash")
			.notNull(),
		paymentAccountId: text("payment_account_id"),
		paymentPhone: text("payment_phone"),
		paymentAccountName: text("payment_account_name"),
		paymentReference: text("payment_reference"),
		paymentProofUrl: text("payment_proof_url"),
		senderAccountName: text("sender_account_name"),
		senderPhone: text("sender_phone"),
		amount: integer("amount").notNull(),
		note: text("note"),
		status: walletRequestStatus("status").default("pending").notNull(),
		reviewNote: text("review_note"),
		reviewedByUserId: text("reviewed_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		reviewedAt: timestamp("reviewed_at"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("wallet_requests_user_id_idx").on(table.userId),
		index("wallet_requests_status_idx").on(table.status),
		index("wallet_requests_created_at_idx").on(table.createdAt),
		index("wallet_requests_payment_account_id_idx").on(table.paymentAccountId),
		index("wallet_requests_payment_reference_idx").on(table.paymentReference),
		uniqueIndex("wallet_requests_unique_payment_reference_fingerprint_idx")
			.on(
				table.paymentAccountId,
				table.amount,
				table.senderPhone,
				table.paymentReference,
			)
			.where(
				sql`${table.paymentReference} is not null and ${table.paymentMethod} <> 'cash' and ${table.type} = 'deposit' and ${table.status} in ('pending', 'approved')`,
			),
		index("wallet_requests_status_created_at_idx").on(
			table.status,
			table.createdAt,
		),
		index("wallet_requests_user_created_at_idx").on(
			table.userId,
			table.createdAt,
		),
	],
);

export const walletProofUploads = pgTable(
	"wallet_proof_uploads",
	{
		key: text("key").primaryKey(),
		userId: text("user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		url: text("url").notNull(),
		consumedAt: timestamp("consumed_at"),
		consumedByRequestId: text("consumed_by_request_id"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("wallet_proof_uploads_user_created_at_idx").on(table.userId, table.createdAt),
		uniqueIndex("wallet_proof_uploads_consumed_request_idx").on(table.consumedByRequestId),
	],
);

export const supportChatThreads = pgTable(
	"support_chat_threads",
	{
		id: text("id").primaryKey(),
		playerUserId: text("player_user_id")
			.notNull()
			.references(() => user.id, { onDelete: "restrict" }),
		status: supportChatThreadStatus("status").default("open").notNull(),
		subject: text("subject").default("Support chat").notNull(),
		lastMessageAt: timestamp("last_message_at").defaultNow().notNull(),
		closedByUserId: text("closed_by_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		closedAt: timestamp("closed_at"),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at")
			.defaultNow()
			.$onUpdate(() => new Date())
			.notNull(),
	},
	(table) => [
		index("support_chat_threads_player_user_id_idx").on(table.playerUserId),
		index("support_chat_threads_status_last_message_idx").on(
			table.status,
			table.lastMessageAt,
		),
		index("support_chat_threads_player_status_idx").on(
			table.playerUserId,
			table.status,
		),
	],
);

export const supportChatMessages = pgTable(
	"support_chat_messages",
	{
		id: text("id").primaryKey(),
		threadId: text("thread_id")
			.notNull()
			.references(() => supportChatThreads.id, { onDelete: "cascade" }),
		senderKind: supportChatSenderKind("sender_kind").notNull(),
		senderUserId: text("sender_user_id").references(() => user.id, {
			onDelete: "set null",
		}),
		body: text("body").notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
	},
	(table) => [
		index("support_chat_messages_thread_created_idx").on(
			table.threadId,
			table.createdAt,
		),
		index("support_chat_messages_sender_created_idx").on(
			table.senderUserId,
			table.createdAt,
		),
	],
);

export const profileRelations = relations(profiles, ({ one }) => ({
	user: one(user, {
		fields: [profiles.userId],
		references: [user.id],
	}),
}));

export const walletRelations = relations(wallets, ({ one }) => ({
	user: one(user, {
		fields: [wallets.userId],
		references: [user.id],
	}),
}));

export const drawRelations = relations(draws, ({ many }) => ({
	bets: many(bets),
}));

export const betRelations = relations(bets, ({ one }) => ({
	draw: one(draws, {
		fields: [bets.drawId],
		references: [draws.id],
	}),
	user: one(user, {
		fields: [bets.userId],
		references: [user.id],
	}),
}));

export const walletRequestRelations = relations(walletRequests, ({ one }) => ({
	reviewedBy: one(user, {
		fields: [walletRequests.reviewedByUserId],
		references: [user.id],
	}),
	user: one(user, {
		fields: [walletRequests.userId],
		references: [user.id],
	}),
}));

export const supportChatThreadRelations = relations(
	supportChatThreads,
	({ many, one }) => ({
		closedBy: one(user, {
			fields: [supportChatThreads.closedByUserId],
			references: [user.id],
		}),
		messages: many(supportChatMessages),
		player: one(user, {
			fields: [supportChatThreads.playerUserId],
			references: [user.id],
		}),
	}),
);

export const supportChatMessageRelations = relations(
	supportChatMessages,
	({ one }) => ({
		sender: one(user, {
			fields: [supportChatMessages.senderUserId],
			references: [user.id],
		}),
		thread: one(supportChatThreads, {
			fields: [supportChatMessages.threadId],
			references: [supportChatThreads.id],
		}),
	}),
);
