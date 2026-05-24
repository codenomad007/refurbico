CREATE TYPE "public"."conversation_channel" AS ENUM('direct', 'assured');--> statement-breakpoint
ALTER TABLE "conversations" ADD COLUMN "channel" "conversation_channel" DEFAULT 'direct' NOT NULL;--> statement-breakpoint
CREATE INDEX "conversations_listing_channel_idx" ON "conversations" USING btree ("listing_id","channel");--> statement-breakpoint
