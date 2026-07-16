CREATE TABLE "wallet_proof_uploads" (
	"key" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"url" text NOT NULL,
	"consumed_at" timestamp,
	"consumed_by_request_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "wallet_proof_uploads_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action,
	CONSTRAINT "wallet_proof_uploads_consumed_request_idx" UNIQUE("consumed_by_request_id")
);
--> statement-breakpoint
CREATE INDEX "wallet_proof_uploads_user_created_at_idx" ON "wallet_proof_uploads" USING btree ("user_id","created_at");
