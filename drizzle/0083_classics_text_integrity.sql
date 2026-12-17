-- Additive ownership and hierarchy constraints. No source text is changed.
CREATE UNIQUE INDEX "work_editions_id_work_idx" ON "classics"."work_editions" ("id", "work_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "work_sections_id_edition_work_idx" ON "classics"."work_sections" ("id", "edition_id", "work_id");
--> statement-breakpoint
CREATE UNIQUE INDEX "work_sections_id_edition_idx" ON "classics"."work_sections" ("id", "edition_id");
--> statement-breakpoint
ALTER TABLE "classics"."work_sections" ADD CONSTRAINT "work_sections_edition_ownership_fk" FOREIGN KEY ("edition_id", "work_id") REFERENCES "classics"."work_editions" ("id", "work_id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "classics"."work_sections" ADD CONSTRAINT "work_sections_parent_edition_fk" FOREIGN KEY ("parent_id", "edition_id") REFERENCES "classics"."work_sections" ("id", "edition_id") DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
ALTER TABLE "classics"."original_text_blocks" ADD CONSTRAINT "original_blocks_section_ownership_fk" FOREIGN KEY ("section_id", "edition_id", "work_id") REFERENCES "classics"."work_sections" ("id", "edition_id", "work_id") ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE "classics"."original_text_blocks" ADD CONSTRAINT "original_blocks_shape_check" CHECK ((block_kind='couplet' AND nullif(btrim(hemistich_first),'') IS NOT NULL AND nullif(btrim(hemistich_second),'') IS NOT NULL) OR (block_kind IN ('hemistich','paragraph') AND nullif(btrim(body),'') IS NOT NULL));
--> statement-breakpoint
CREATE FUNCTION "classics"."lock_section_hierarchy"() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, classics AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext(NEW.edition_id));
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER "work_sections_hierarchy_lock" BEFORE INSERT OR UPDATE ON "classics"."work_sections" FOR EACH ROW EXECUTE FUNCTION "classics"."lock_section_hierarchy"();
--> statement-breakpoint
CREATE FUNCTION "classics"."check_section_hierarchy"() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, classics AS $$
BEGIN
  IF EXISTS (
    WITH RECURSIVE ancestors AS (
      SELECT id,parent_id,ARRAY[id] AS visited,false AS cycle FROM classics.work_sections WHERE id=NEW.parent_id AND edition_id=NEW.edition_id
      UNION ALL
      SELECT s.id,s.parent_id,a.visited||s.id,s.id=ANY(a.visited) FROM classics.work_sections s JOIN ancestors a ON s.id=a.parent_id WHERE NOT a.cycle
    ) SELECT 1 FROM ancestors WHERE id=NEW.id OR cycle
  ) THEN RAISE EXCEPTION 'Section hierarchy contains a cycle' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE CONSTRAINT TRIGGER "work_sections_no_cycles" AFTER INSERT OR UPDATE ON "classics"."work_sections" DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION "classics"."check_section_hierarchy"();
