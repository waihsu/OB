CREATE TYPE "public"."push_platform" AS ENUM('android', 'ios');
--> statement-breakpoint
CREATE TABLE "player_push_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"platform" "push_platform" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "player_push_tokens_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "player_push_tokens_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE INDEX "player_push_tokens_user_updated_idx" ON "player_push_tokens" USING btree ("user_id","updated_at");
