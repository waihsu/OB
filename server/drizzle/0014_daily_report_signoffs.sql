CREATE TABLE "daily_report_signoffs" (
	"report_date" text PRIMARY KEY NOT NULL,
	"start_at" timestamp NOT NULL,
	"end_at" timestamp NOT NULL,
	"snapshot" jsonb NOT NULL,
	"note" text,
	"signed_by_user_id" text,
	"signed_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daily_report_signoffs" ADD CONSTRAINT "daily_report_signoffs_signed_by_user_id_user_id_fk" FOREIGN KEY ("signed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;