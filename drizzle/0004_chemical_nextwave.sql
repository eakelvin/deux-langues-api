CREATE INDEX "conversation_turns_session_id_idx" ON "conversation_turns" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "mistakes_due_on_idx" ON "mistakes" USING btree ("due_on");