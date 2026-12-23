CREATE TABLE "activity_emails" (
	"user_id" uuid NOT NULL,
	"actor_user_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_emails_user_id_kind_actor_user_id_pk" PRIMARY KEY("user_id","kind","actor_user_id")
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_follows" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_messages" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "unsubscribe_token" uuid DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_emails" ADD CONSTRAINT "activity_emails_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_emails" ADD CONSTRAINT "activity_emails_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_unsubscribe_token_unique" UNIQUE("unsubscribe_token");--> statement-breakpoint
-- Start quiet: followers and chats from before this feature don't trigger emails.
INSERT INTO "activity_emails" ("user_id", "actor_user_id", "kind", "sent_at") SELECT "following_id", "follower_id", 'FOLLOW', "created_at" FROM "follows" ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "activity_emails" ("user_id", "actor_user_id", "kind", "sent_at") SELECT m."user_id", o."user_id", 'MESSAGE', c."last_message_at" FROM "conversation_members" m JOIN "conversation_members" o ON o."conversation_id" = m."conversation_id" AND o."user_id" <> m."user_id" JOIN "conversations" c ON c."id" = m."conversation_id" ON CONFLICT DO NOTHING;
