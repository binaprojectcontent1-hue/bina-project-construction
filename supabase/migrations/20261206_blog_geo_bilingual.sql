-- ==============================================================================
-- BINA PROJECT SUPABASE MIGRATION: BLOG GEO, E-E-A-T & BILINGUAL CONTENT
-- Migration Date: 2026-12-06
-- Description:
--   Adds optional GEO fields (key_takeaways, faqs, author_role, cover_caption)
--   and optional English translation fields (title_en, excerpt_en, content_en,
--   meta_title_en, meta_description_en, key_takeaways_en, faqs_en) to articles.
-- ==============================================================================

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS key_takeaways TEXT,
  ADD COLUMN IF NOT EXISTS key_takeaways_en TEXT,
  ADD COLUMN IF NOT EXISTS faqs JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS faqs_en JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS author_role VARCHAR(150),
  ADD COLUMN IF NOT EXISTS cover_caption TEXT,
  ADD COLUMN IF NOT EXISTS title_en TEXT,
  ADD COLUMN IF NOT EXISTS excerpt_en TEXT,
  ADD COLUMN IF NOT EXISTS content_en TEXT,
  ADD COLUMN IF NOT EXISTS meta_title_en VARCHAR(160),
  ADD COLUMN IF NOT EXISTS meta_description_en VARCHAR(300);
