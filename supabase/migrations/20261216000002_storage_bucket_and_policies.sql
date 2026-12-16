-- MineMart Image Hub: Supabase Storage Bucket & RLS Policies
-- Creates the public `minemart-images` bucket for direct image delivery
-- while restricting uploads, updates, and deletions strictly to the authenticated admin.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'minemart-images',
  'minemart-images',
  true,
  10485760, -- 10 MB per image
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access so Direct Image URLs work on MineMart storefront & anywhere else without login
DROP POLICY IF EXISTS "minemart_public_read" ON storage.objects;
CREATE POLICY "minemart_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'minemart-images');

-- Admin-only upload access
DROP POLICY IF EXISTS "minemart_admin_insert" ON storage.objects;
CREATE POLICY "minemart_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'minemart-images'
    AND public.is_minemart_admin()
  );

-- Admin-only update access
DROP POLICY IF EXISTS "minemart_admin_update" ON storage.objects;
CREATE POLICY "minemart_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'minemart-images'
    AND public.is_minemart_admin()
  )
  WITH CHECK (
    bucket_id = 'minemart-images'
    AND public.is_minemart_admin()
  );

-- Admin-only delete access
DROP POLICY IF EXISTS "minemart_admin_delete" ON storage.objects;
CREATE POLICY "minemart_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'minemart-images'
    AND public.is_minemart_admin()
  );
