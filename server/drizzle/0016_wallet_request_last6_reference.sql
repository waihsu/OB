DROP INDEX IF EXISTS "wallet_requests_unique_payment_reference_idx";
CREATE UNIQUE INDEX "wallet_requests_unique_payment_reference_fingerprint_idx"
ON "wallet_requests" USING btree ("payment_account_id","amount","sender_phone","payment_reference")
WHERE "payment_reference" IS NOT NULL
  AND "payment_method" <> 'cash'
  AND "type" = 'deposit'
  AND "status" IN ('pending', 'approved');
