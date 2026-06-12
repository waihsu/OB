ALTER TABLE "wallet_requests" ADD COLUMN "payment_account_id" text;
ALTER TABLE "wallet_requests" ADD COLUMN "sender_account_name" text;
ALTER TABLE "wallet_requests" ADD COLUMN "sender_phone" text;
CREATE INDEX "wallet_requests_payment_account_id_idx" ON "wallet_requests" USING btree ("payment_account_id");
