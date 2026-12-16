-- MineMart Image Hub: Short URL Support (`https://img.minemart.in/i/<code>`)
-- Safe additive migration: preserves all existing image_assets rows, URLs, and admin-only RLS policies.

-- 1. Helper to generate clean, URL-safe 7-character short codes
CREATE OR REPLACE FUNCTION public.generate_short_code()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  chars text := 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  result text := '';
  bytes bytea;
  i integer;
  candidate text;
  exists_already boolean;
BEGIN
  LOOP
    result := '';
    bytes := gen_random_bytes(7);
    FOR i IN 0..6 LOOP
      result := result || substr(chars, (get_byte(bytes, i) % length(chars)) + 1, 1);
    END LOOP;
    candidate := result;
    SELECT EXISTS (
      SELECT 1 FROM public.image_assets WHERE short_code = candidate
    ) INTO exists_already;
    EXIT WHEN NOT exists_already;
  END LOOP;
  RETURN candidate;
END;
$$;

-- 2. Add short_code column to image_assets
ALTER TABLE public.image_assets
  ADD COLUMN IF NOT EXISTS short_code text;

-- Backfill any existing rows created before this migration
UPDATE public.image_assets
SET short_code = public.generate_short_code()
WHERE short_code IS NULL;

-- Enforce uniqueness, format check, and NOT NULL
ALTER TABLE public.image_assets
  ALTER COLUMN short_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_image_assets_short_code
  ON public.image_assets (short_code);

ALTER TABLE public.image_assets
  DROP CONSTRAINT IF EXISTS chk_image_assets_short_code_format;

ALTER TABLE public.image_assets
  ADD CONSTRAINT chk_image_assets_short_code_format
  CHECK (short_code ~ '^[A-Za-z0-9_-]{4,24}$');

-- 3. Trigger to auto-populate short_code on new inserts if omitted (keeps existing web app compatible)
CREATE OR REPLACE FUNCTION public.assign_image_short_code()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.short_code IS NULL OR char_length(trim(NEW.short_code)) = 0 THEN
    NEW.short_code := public.generate_short_code();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_image_assets_assign_short_code ON public.image_assets;
CREATE TRIGGER trg_image_assets_assign_short_code
  BEFORE INSERT ON public.image_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_image_short_code();

-- 4. Secure public lookup function for the Short URL redirect endpoint.
-- Uses SECURITY DEFINER to return ONLY the public_url for an active short_code
-- without weakening admin-only RLS on image_assets or exposing admin metadata.
CREATE OR REPLACE FUNCTION public.resolve_short_image_url(p_code text)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public_url
  FROM public.image_assets
  WHERE short_code = p_code
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.resolve_short_image_url(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_short_image_url(text) TO anon, authenticated;
