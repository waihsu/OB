ALTER TABLE "bet_limits" ADD COLUMN "game_type" "draw_game_type" DEFAULT 'two_d' NOT NULL;--> statement-breakpoint
WITH ranked_active_limits AS (
	SELECT
		"id",
		row_number() OVER (PARTITION BY "game_type" ORDER BY "updated_at" DESC, "id" DESC) AS "rank"
	FROM "bet_limits"
	WHERE "is_active" = true
)
UPDATE "bet_limits"
SET "is_active" = false,
	"updated_at" = now()
WHERE "id" IN (
	SELECT "id" FROM ranked_active_limits WHERE "rank" > 1
);--> statement-breakpoint
CREATE UNIQUE INDEX "bet_limits_active_game_type_idx" ON "bet_limits" USING btree ("game_type") WHERE "bet_limits"."is_active" = true;
