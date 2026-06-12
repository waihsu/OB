CREATE TYPE "public"."wallet_request_status" AS ENUM('pending', 'approved', 'rejected', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."wallet_request_type" AS ENUM('deposit', 'withdrawal');--> statement-breakpoint
CREATE TABLE "wallet_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"type" "wallet_request_type" NOT NULL,
	"amount" integer NOT NULL,
	"note" text,
	"status" "wallet_request_status" DEFAULT 'pending' NOT NULL,
	"review_note" text,
	"reviewed_by_user_id" text,
	"reviewed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "wallet_requests" ADD CONSTRAINT "wallet_requests_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wallet_requests" ADD CONSTRAINT "wallet_requests_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wallet_requests_user_id_idx" ON "wallet_requests" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "wallet_requests_status_idx" ON "wallet_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "wallet_requests_created_at_idx" ON "wallet_requests" USING btree ("created_at");