CREATE TYPE "public"."delivery_scope" AS ENUM('local', 'nationwide');--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "delivery_scope" "delivery_scope" DEFAULT 'local' NOT NULL;--> statement-breakpoint
