CREATE INDEX "draws_status_created_at_idx" ON "draws" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "bets_draw_number_status_idx" ON "bets" USING btree ("draw_id","number","status");--> statement-breakpoint
CREATE INDEX "bets_status_created_at_idx" ON "bets" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "bets_user_created_at_idx" ON "bets" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "ledger_entries_reference_idx" ON "ledger_entries" USING btree ("reference_type","reference_id");--> statement-breakpoint
CREATE INDEX "ledger_entries_type_created_at_idx" ON "ledger_entries" USING btree ("type","created_at");--> statement-breakpoint
CREATE INDEX "ledger_entries_user_created_at_idx" ON "ledger_entries" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_action_created_at_idx" ON "audit_logs" USING btree ("action","created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_actor_created_at_idx" ON "audit_logs" USING btree ("actor_user_id","created_at");--> statement-breakpoint
CREATE INDEX "audit_logs_entity_created_at_idx" ON "audit_logs" USING btree ("entity_type","entity_id","created_at");--> statement-breakpoint
CREATE INDEX "wallet_requests_payment_reference_idx" ON "wallet_requests" USING btree ("payment_reference");--> statement-breakpoint
CREATE INDEX "wallet_requests_status_created_at_idx" ON "wallet_requests" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "wallet_requests_user_created_at_idx" ON "wallet_requests" USING btree ("user_id","created_at");
