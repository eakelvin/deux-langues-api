-- Solo-testing learning data had no owner; wipe before attaching user_id.
DELETE FROM "review_attempts";--> statement-breakpoint
DELETE FROM "mistakes";--> statement-breakpoint
DELETE FROM "conversation_turns";--> statement-breakpoint
DELETE FROM "conversation_sessions";--> statement-breakpoint
DELETE FROM "exercises";--> statement-breakpoint
DELETE FROM "daily_progress";--> statement-breakpoint
ALTER TABLE "daily_progress" DROP CONSTRAINT "daily_progress_date_unique";--> statement-breakpoint
ALTER TABLE "conversation_sessions" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "daily_progress" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "exercises" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "mistakes" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "conversation_sessions" ADD CONSTRAINT "conversation_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_progress" ADD CONSTRAINT "daily_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mistakes" ADD CONSTRAINT "mistakes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_sessions_user_id_idx" ON "conversation_sessions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "daily_progress_user_id_idx" ON "daily_progress" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "exercises_user_id_idx" ON "exercises" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "mistakes_user_id_due_on_idx" ON "mistakes" USING btree ("user_id","due_on");--> statement-breakpoint
ALTER TABLE "daily_progress" ADD CONSTRAINT "daily_progress_user_id_date_unique" UNIQUE("user_id","date");
