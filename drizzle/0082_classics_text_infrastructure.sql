-- Phase 3: Reusable Classical Literary Text Infrastructure
-- Additive, non-destructive migration under the existing "classics" schema.

CREATE EXTENSION IF NOT EXISTS pg_trgm;
--> statement-breakpoint

ALTER TABLE "classics"."literary_works"
  ADD COLUMN IF NOT EXISTS "slug" text,
  ADD COLUMN IF NOT EXISTS "alternative_titles" jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS "author_slug" text,
  ADD COLUMN IF NOT EXISTS "literary_form" text NOT NULL DEFAULT 'poetry',
  ADD COLUMN IF NOT EXISTS "publication_status" text NOT NULL DEFAULT 'draft',
  ADD COLUMN IF NOT EXISTS "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS "updated_at" timestamp with time zone NOT NULL DEFAULT now();
--> statement-breakpoint

UPDATE "classics"."literary_works"
SET "slug" = "id", "author_slug" = 'ferdowsi', "literary_form" = 'poetry'
WHERE "id" = 'shahnameh' AND "slug" IS NULL;
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "literary_works_slug_idx"
  ON "classics"."literary_works" ("slug");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "classics"."work_editions" (
  "id" text PRIMARY KEY NOT NULL,
  "work_id" text NOT NULL REFERENCES "classics"."literary_works"("id") ON DELETE RESTRICT,
  "slug" text NOT NULL,
  "title" text NOT NULL,
  "editor" text,
  "publisher" text,
  "publication_year" text,
  "language" text NOT NULL DEFAULT 'fa',
  "source_provider" text NOT NULL,
  "source_name" text,
  "source_url" text,
  "source_revision" text,
  "license" text,
  "attribution" text,
  "rights_notes" text,
  "text_checksum" text,
  "section_count" integer NOT NULL DEFAULT 0,
  "block_count" integer NOT NULL DEFAULT 0,
  "couplet_count" integer NOT NULL DEFAULT 0,
  "hemistich_count" integer NOT NULL DEFAULT 0,
  "is_default" boolean NOT NULL DEFAULT false,
  "publication_status" text NOT NULL DEFAULT 'draft',
  "verification_status" text NOT NULL DEFAULT 'unverified',
  "imported_at" timestamp with time zone NOT NULL DEFAULT now(),
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "work_editions_work_slug_idx"
  ON "classics"."work_editions" ("work_id", "slug");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "work_editions_work_status_idx"
  ON "classics"."work_editions" ("work_id", "publication_status", "is_default");
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "classics"."work_sections" (
  "id" text PRIMARY KEY NOT NULL,
  "work_id" text NOT NULL REFERENCES "classics"."literary_works"("id") ON DELETE RESTRICT,
  "edition_id" text NOT NULL REFERENCES "classics"."work_editions"("id") ON DELETE CASCADE,
  "parent_id" text,
  "source_id" text NOT NULL,
  "slug" text NOT NULL,
  "full_path" text NOT NULL,
  "title" text NOT NULL,
  "normalized_title" text NOT NULL DEFAULT '',
  "section_type" text NOT NULL DEFAULT 'section',
  "depth" integer NOT NULL DEFAULT 0,
  "sort_order" integer NOT NULL DEFAULT 0,
  "global_order" integer NOT NULL DEFAULT 0,
  "has_text" boolean NOT NULL DEFAULT false,
  "block_count" integer NOT NULL DEFAULT 0,
  "couplet_count" integer NOT NULL DEFAULT 0,
  "description" text,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "work_sections_edition_path_idx"
  ON "classics"."work_sections" ("edition_id", "full_path");
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "work_sections_edition_source_idx"
  ON "classics"."work_sections" ("edition_id", "source_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "work_sections_parent_order_idx"
  ON "classics"."work_sections" ("edition_id", "parent_id", "sort_order");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "work_sections_global_order_idx"
  ON "classics"."work_sections" ("edition_id", "global_order");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "work_sections_normalized_title_trgm_idx"
  ON "classics"."work_sections" USING gin ("normalized_title" gin_trgm_ops);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "classics"."original_text_blocks" (
  "id" text PRIMARY KEY NOT NULL,
  "work_id" text NOT NULL REFERENCES "classics"."literary_works"("id") ON DELETE RESTRICT,
  "edition_id" text NOT NULL REFERENCES "classics"."work_editions"("id") ON DELETE CASCADE,
  "section_id" text NOT NULL REFERENCES "classics"."work_sections"("id") ON DELETE CASCADE,
  "source_id" text NOT NULL,
  "block_kind" text NOT NULL DEFAULT 'couplet',
  "sort_order" integer NOT NULL DEFAULT 0,
  "verse_number" integer,
  "hemistich_position" text,
  "hemistich_first" text,
  "hemistich_second" text,
  "body" text,
  "normalized_text" text NOT NULL DEFAULT '',
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE UNIQUE INDEX IF NOT EXISTS "original_text_blocks_edition_source_idx"
  ON "classics"."original_text_blocks" ("edition_id", "source_id");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "original_text_blocks_section_order_idx"
  ON "classics"."original_text_blocks" ("section_id", "sort_order");
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "original_text_blocks_normalized_trgm_idx"
  ON "classics"."original_text_blocks" USING gin ("normalized_text" gin_trgm_ops);
--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "classics"."text_block_annotations" (
  "id" text PRIMARY KEY NOT NULL,
  "text_block_id" text NOT NULL REFERENCES "classics"."original_text_blocks"("id") ON DELETE CASCADE,
  "annotation_type" text NOT NULL,
  "body" text NOT NULL,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now()
);
--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "text_block_annotations_block_idx"
  ON "classics"."text_block_annotations" ("text_block_id", "annotation_type");
