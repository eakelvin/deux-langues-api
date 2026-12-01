CREATE TYPE "public"."error_category" AS ENUM('adjective_agreement', 'noun_agreement', 'verb_tense', 'verb_conjugation', 'mood', 'auxiliary', 'preposition', 'gender', 'article', 'pronoun', 'negation', 'vocabulary', 'word_order', 'spelling', 'plural');--> statement-breakpoint
CREATE TYPE "public"."exercise_flow" AS ENUM('written', 'mimic', 'conversation');--> statement-breakpoint
CREATE TYPE "public"."review_result" AS ENUM('correct', 'incorrect');--> statement-breakpoint
CREATE TYPE "public"."turn_role" AS ENUM('user', 'assistant');--> statement-breakpoint

CREATE TABLE "conversation_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conversation_turns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"role" "turn_role" NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"date" date NOT NULL,
	"written" boolean DEFAULT false NOT NULL,
	"mimic" boolean DEFAULT false NOT NULL,
	"conversation" boolean DEFAULT false NOT NULL,
	CONSTRAINT "daily_progress_date_unique" UNIQUE("date")
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"flow" "exercise_flow" NOT NULL,
	"prompt" text NOT NULL,
	"response" text,
	"reply" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mistakes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"flow" "exercise_flow" NOT NULL,
	"category" "error_category" NOT NULL,
	"phrase" text NOT NULL,
	"original" text NOT NULL,
	"corrected" text NOT NULL,
	"explanation" text NOT NULL,
	"source_id" uuid NOT NULL,
	"word_count" integer NOT NULL,
	"due_on" date DEFAULT current_date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mistake_id" uuid NOT NULL,
	"result" "review_result" NOT NULL,
	"answer" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conversation_turns" ADD CONSTRAINT "conversation_turns_session_id_conversation_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."conversation_sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_attempts" ADD CONSTRAINT "review_attempts_mistake_id_mistakes_id_fk" FOREIGN KEY ("mistake_id") REFERENCES "public"."mistakes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversation_turns_session_id_idx" ON "conversation_turns" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "mistakes_due_on_idx" ON "mistakes" USING btree ("due_on");