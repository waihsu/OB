CREATE TYPE "public"."wallet_payment_method" AS ENUM('cash', 'kpay', 'wavepay');--> statement-breakpoint
ALTER TABLE "wallet_requests" ADD COLUMN "payment_method" "wallet_payment_method" DEFAULT 'cash' NOT NULL;--> statement-breakpoint
ALTER TABLE "wallet_requests" ADD COLUMN "payment_phone" text;--> statement-breakpoint
ALTER TABLE "wallet_requests" ADD COLUMN "payment_account_name" text;--> statement-breakpoint
ALTER TABLE "wallet_requests" ADD COLUMN "payment_reference" text;