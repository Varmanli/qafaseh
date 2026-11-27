CREATE TABLE "classics"."literary_worlds" ("id" text PRIMARY KEY, "slug" text NOT NULL UNIQUE, "title" text NOT NULL, "author_reference_id" varchar REFERENCES "public"."ReferenceItem"("id") ON DELETE SET NULL);--> statement-breakpoint
CREATE TABLE "classics"."literary_works" ("id" text PRIMARY KEY, "world_id" text NOT NULL REFERENCES "classics"."literary_worlds"("id") ON DELETE RESTRICT, "title" text NOT NULL, "catalog_book_id" varchar REFERENCES "public"."CatalogBook"("id") ON DELETE SET NULL);--> statement-breakpoint
INSERT INTO "classics"."literary_worlds" (id,slug,title) VALUES ('ferdowsi','ferdowsi','شاهنامه‌سرا');--> statement-breakpoint
INSERT INTO "classics"."literary_works" (id,world_id,title) VALUES ('shahnameh','ferdowsi','شاهنامه');--> statement-breakpoint
ALTER TABLE "classics"."characters" ADD COLUMN "work_id" text NOT NULL DEFAULT 'shahnameh' REFERENCES "classics"."literary_works"("id") ON DELETE RESTRICT;--> statement-breakpoint
ALTER TABLE "classics"."stories" ADD COLUMN "work_id" text NOT NULL DEFAULT 'shahnameh' REFERENCES "classics"."literary_works"("id") ON DELETE RESTRICT;--> statement-breakpoint
CREATE INDEX "characters_work_idx" ON "classics"."characters" (work_id);--> statement-breakpoint
CREATE INDEX "stories_work_idx" ON "classics"."stories" (work_id);
