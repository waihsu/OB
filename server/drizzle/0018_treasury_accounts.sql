CREATE TYPE "public"."treasury_account_type" AS ENUM('cash', 'kpay', 'wavepay', 'bank');--> statement-breakpoint
CREATE TYPE "public"."treasury_entry_type" AS ENUM('player_deposit', 'player_withdrawal', 'owner_capital', 'expense', 'adjustment');--> statement-breakpoint
CREATE TABLE "treasury_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"type" "treasury_account_type" NOT NULL,
	"payment_account_id" text,
	"balance" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
CREATE TABLE "treasury_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"type" "treasury_entry_type" NOT NULL,
	"amount" integer NOT NULL,
	"balance_after" integer NOT NULL,
	"reference_type" text NOT NULL,
	"reference_id" text NOT NULL,
	"note" text,
	"created_by_user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "treasury_entries" ADD CONSTRAINT "treasury_entries_account_id_treasury_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "public"."treasury_accounts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treasury_entries" ADD CONSTRAINT "treasury_entries_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "treasury_accounts_payment_account_id_idx" ON "treasury_accounts" USING btree ("payment_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "treasury_entries_reference_once_idx" ON "treasury_entries" USING btree ("account_id","type","reference_type","reference_id");--> statement-breakpoint
CREATE INDEX "treasury_entries_account_created_at_idx" ON "treasury_entries" USING btree ("account_id","created_at");
