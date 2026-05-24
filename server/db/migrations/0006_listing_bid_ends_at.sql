ALTER TABLE "listings" ADD COLUMN "bid_ends_at" timestamp with time zone;--> statement-breakpoint
UPDATE "listings" SET "bid_ends_at" = "created_at" + interval '7 days' WHERE "sale_mode" <> 'direct' AND "bid_ends_at" IS NULL;--> statement-breakpoint
