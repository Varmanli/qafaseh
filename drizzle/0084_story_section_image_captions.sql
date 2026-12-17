ALTER TABLE classics.story_sections
  ADD COLUMN IF NOT EXISTS image_title text,
  ADD COLUMN IF NOT EXISTS image_caption text,
  ADD COLUMN IF NOT EXISTS reading_images jsonb;
