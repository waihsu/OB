CREATE TABLE "bet_number_limits" (
    "id" text PRIMARY KEY NOT NULL,
    "number" text NOT NULL,
    "max_bet" integer,
    "per_number_cap" integer,
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp DEFAULT now() NOT NULL,
    "updated_at" timestamp DEFAULT now() NOT NULL
);

-- Active per-number row uniqueness
CREATE UNIQUE INDEX IF NOT EXISTS "bet_number_limits_active_number_idx"
ON "bet_number_limits" ("number")
WHERE ("is_active" = true);

CREATE INDEX IF NOT EXISTS "bet_number_limits_number_idx" ON "bet_number_limits" ("number");
