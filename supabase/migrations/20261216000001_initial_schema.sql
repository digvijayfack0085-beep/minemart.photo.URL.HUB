-- MineMart Image Hub: Initial Schema, Admin Authorization, Folder Tree, and Image Metadata
-- Run this migration in Supabase SQL Editor or via Supabase CLI (`supabase db push`).

-- 1. Helper extension for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Authorized Administrator Allowlist
-- Only users listed here can access management metadata or upload/modify/delete assets.
-- Add your first admin after creating the account in Supabase Authentication -> Users:
--   INSERT INTO public.admin_users (user_id, email)
--   SELECT id, email FROM auth.users WHERE email = 'admin@yourdomain.com';
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Logged-in user can only check their own admin membership row; no client writes allowed.
DROP POLICY IF EXISTS "admin_users_self_read" ON public.admin_users;
CREATE POLICY "admin_users_self_read"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    OR lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );

-- Security-definer helper used by table and storage RLS policies
CREATE OR REPLACE FUNCTION public.is_minemart_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users a
    WHERE auth.uid() IS NOT NULL
      AND (
        a.user_id = auth.uid()
        OR lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_minemart_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_minemart_admin() TO authenticated;

-- 3. Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 4. Virtual Folders Table (image_folders)
CREATE TABLE IF NOT EXISTS public.image_folders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  slug text NOT NULL CHECK (char_length(trim(slug)) BETWEEN 1 AND 100),
  parent_id uuid REFERENCES public.image_folders(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_image_folders_unique_sibling_name
  ON public.image_folders (
    coalesce(parent_id, '00000000-0000-0000-0000-000000000000'::uuid),
    lower(trim(name))
  );

CREATE INDEX IF NOT EXISTS idx_image_folders_parent_id
  ON public.image_folders (parent_id);

DROP TRIGGER IF EXISTS trg_image_folders_updated_at ON public.image_folders;
CREATE TRIGGER trg_image_folders_updated_at
  BEFORE UPDATE ON public.image_folders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.image_folders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "image_folders_admin_select" ON public.image_folders;
CREATE POLICY "image_folders_admin_select"
  ON public.image_folders
  FOR SELECT
  TO authenticated
  USING (public.is_minemart_admin());

DROP POLICY IF EXISTS "image_folders_admin_insert" ON public.image_folders;
CREATE POLICY "image_folders_admin_insert"
  ON public.image_folders
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_minemart_admin());

DROP POLICY IF EXISTS "image_folders_admin_update" ON public.image_folders;
CREATE POLICY "image_folders_admin_update"
  ON public.image_folders
  FOR UPDATE
  TO authenticated
  USING (public.is_minemart_admin())
  WITH CHECK (public.is_minemart_admin());

DROP POLICY IF EXISTS "image_folders_admin_delete" ON public.image_folders;
CREATE POLICY "image_folders_admin_delete"
  ON public.image_folders
  FOR DELETE
  TO authenticated
  USING (public.is_minemart_admin());

-- 5. Image Assets Metadata Table (image_assets)
CREATE TABLE IF NOT EXISTS public.image_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_name text NOT NULL CHECK (char_length(trim(original_name)) > 0),
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 160),
  storage_path text NOT NULL UNIQUE CHECK (char_length(trim(storage_path)) > 0),
  public_url text NOT NULL CHECK (char_length(trim(public_url)) > 0),
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp')),
  file_size bigint NOT NULL CHECK (file_size > 0),
  width integer CHECK (width IS NULL OR width > 0),
  height integer CHECK (height IS NULL OR height > 0),
  folder_id uuid NOT NULL REFERENCES public.image_folders(id) ON DELETE RESTRICT,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_image_assets_folder_id
  ON public.image_assets (folder_id);

CREATE INDEX IF NOT EXISTS idx_image_assets_created_at_desc
  ON public.image_assets (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_image_assets_mime_type
  ON public.image_assets (mime_type);

CREATE INDEX IF NOT EXISTS idx_image_assets_display_name
  ON public.image_assets (lower(display_name));

CREATE INDEX IF NOT EXISTS idx_image_assets_file_size
  ON public.image_assets (file_size);

DROP TRIGGER IF EXISTS trg_image_assets_updated_at ON public.image_assets;
CREATE TRIGGER trg_image_assets_updated_at
  BEFORE UPDATE ON public.image_assets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.image_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "image_assets_admin_select" ON public.image_assets;
CREATE POLICY "image_assets_admin_select"
  ON public.image_assets
  FOR SELECT
  TO authenticated
  USING (public.is_minemart_admin());

DROP POLICY IF EXISTS "image_assets_admin_insert" ON public.image_assets;
CREATE POLICY "image_assets_admin_insert"
  ON public.image_assets
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_minemart_admin());

DROP POLICY IF EXISTS "image_assets_admin_update" ON public.image_assets;
CREATE POLICY "image_assets_admin_update"
  ON public.image_assets
  FOR UPDATE
  TO authenticated
  USING (public.is_minemart_admin())
  WITH CHECK (public.is_minemart_admin());

DROP POLICY IF EXISTS "image_assets_admin_delete" ON public.image_assets;
CREATE POLICY "image_assets_admin_delete"
  ON public.image_assets
  FOR DELETE
  TO authenticated
  USING (public.is_minemart_admin());

-- 6. Seed Initial MineMart Fashion Folder Structure
INSERT INTO public.image_folders (name, slug, parent_id)
SELECT v.name, v.slug, NULL
FROM (
  VALUES
    ('Women''s Fashion', 'womens-fashion'),
    ('Men''s Fashion', 'mens-fashion'),
    ('Accessories', 'accessories'),
    ('Footwear', 'footwear'),
    ('Banners', 'banners'),
    ('Other Images', 'other-images')
) AS v(name, slug)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.image_folders f
  WHERE f.parent_id IS NULL
    AND lower(trim(f.name)) = lower(trim(v.name))
);
