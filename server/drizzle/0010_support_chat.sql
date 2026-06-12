CREATE TYPE "public"."support_chat_thread_status" AS ENUM('open', 'closed');--> statement-breakpoint
CREATE TYPE "public"."support_chat_sender_kind" AS ENUM('admin', 'player');--> statement-breakpoint
CREATE TABLE "support_chat_threads" (
	"id" text PRIMARY KEY NOT NULL,
	"player_user_id" text NOT NULL,
	"status" "support_chat_thread_status" DEFAULT 'open' NOT NULL,
	"subject" text DEFAULT 'Support chat' NOT NULL,
	"last_message_at" timestamp DEFAULT now() NOT NULL,
	"closed_by_user_id" text,
	"closed_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_chat_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"thread_id" text NOT NULL,
	"sender_kind" "support_chat_sender_kind" NOT NULL,
	"sender_user_id" text,
	"body" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "support_chat_threads" ADD CONSTRAINT "support_chat_threads_player_user_id_user_id_fk" FOREIGN KEY ("player_user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_chat_threads" ADD CONSTRAINT "support_chat_threads_closed_by_user_id_user_id_fk" FOREIGN KEY ("closed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_chat_messages" ADD CONSTRAINT "support_chat_messages_thread_id_support_chat_threads_id_fk" FOREIGN KEY ("thread_id") REFERENCES "public"."support_chat_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "support_chat_messages" ADD CONSTRAINT "support_chat_messages_sender_user_id_user_id_fk" FOREIGN KEY ("sender_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "support_chat_threads_player_user_id_idx" ON "support_chat_threads" USING btree ("player_user_id");--> statement-breakpoint
CREATE INDEX "support_chat_threads_status_last_message_idx" ON "support_chat_threads" USING btree ("status","last_message_at");--> statement-breakpoint
CREATE INDEX "support_chat_threads_player_status_idx" ON "support_chat_threads" USING btree ("player_user_id","status");--> statement-breakpoint
CREATE INDEX "support_chat_messages_thread_created_idx" ON "support_chat_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE INDEX "support_chat_messages_sender_created_idx" ON "support_chat_messages" USING btree ("sender_user_id","created_at");
