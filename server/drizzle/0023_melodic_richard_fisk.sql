ALTER TYPE "public"."draw_status" ADD VALUE 'result_pending_review' BEFORE 'resulted';--> statement-breakpoint
ALTER TABLE "draws" ADD COLUMN "result_proposed_by_user_id" text;--> statement-breakpoint
ALTER TABLE "draws" ADD COLUMN "result_proposed_at" timestamp;--> statement-breakpoint
ALTER TABLE "draws" ADD COLUMN "result_confirmed_by_user_id" text;--> statement-breakpoint
ALTER TABLE "draws" ADD COLUMN "result_confirmed_at" timestamp;--> statement-breakpoint
ALTER TABLE "draws" ADD CONSTRAINT "draws_result_proposed_by_user_id_user_id_fk" FOREIGN KEY ("result_proposed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "draws" ADD CONSTRAINT "draws_result_confirmed_by_user_id_user_id_fk" FOREIGN KEY ("result_confirmed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;