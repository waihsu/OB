ALTER TABLE "bet_number_limits"
ADD COLUMN IF NOT EXISTS "is_blocked" boolean DEFAULT false NOT NULL;
