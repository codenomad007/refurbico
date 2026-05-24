-- Remove `both` from sale_mode: each listing is either peer direct or Refurbico Assured, never both.
UPDATE "listings" SET "sale_mode" = 'assured' WHERE "sale_mode" = 'both' AND "verification_status" = 'assured_eligible';--> statement-breakpoint
UPDATE "listings" SET "sale_mode" = 'direct' WHERE "sale_mode" = 'both';--> statement-breakpoint
UPDATE "orders" SET "mode" = 'assured' WHERE "mode" = 'both';--> statement-breakpoint

ALTER TYPE "sale_mode" RENAME TO "sale_mode_old";--> statement-breakpoint
CREATE TYPE "sale_mode" AS ENUM('direct', 'assured');--> statement-breakpoint

ALTER TABLE "listings" ALTER COLUMN "sale_mode" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "listings" ALTER COLUMN "sale_mode" TYPE "sale_mode" USING ("sale_mode"::text::"sale_mode");--> statement-breakpoint
ALTER TABLE "listings" ALTER COLUMN "sale_mode" SET DEFAULT 'direct'::"sale_mode";--> statement-breakpoint

ALTER TABLE "orders" ALTER COLUMN "mode" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "mode" TYPE "sale_mode" USING ("mode"::text::"sale_mode");--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "mode" SET DEFAULT 'assured'::"sale_mode";--> statement-breakpoint

DROP TYPE "sale_mode_old";--> statement-breakpoint
