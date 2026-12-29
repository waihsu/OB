CREATE TYPE "public"."draw_game_type" AS ENUM('two_d', 'three_d');--> statement-breakpoint
ALTER TABLE "draws" ADD COLUMN "game_type" "draw_game_type" DEFAULT 'two_d' NOT NULL;