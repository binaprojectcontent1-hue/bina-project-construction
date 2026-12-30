-- ==============================================================================
-- BINA PROJECT — STORAGE POLICY HARDENING (Pentest finding M-01)
-- Constrains anonymous writes to the private `job-applications` bucket so that a
-- direct Supabase Storage API call (bypassing the Cloudflare `apply` Function)
-- still produces sane, predictable CV files.
-- Created: 2026-12-30
-- ==============================================================================

-- Tighten the anonymous resume-upload policy: require a .pdf object name and
-- reject path-traversal sequences. The bucket itself stays private (public = false),
-- so uploaded CVs are only readable by authenticated admins.
DROP POLICY IF EXISTS "Public Upload Resumes" ON storage.objects;
CREATE POLICY "Public Upload Resumes"
    ON storage.objects FOR INSERT
    WITH CHECK (
        bucket_id = 'job-applications'
        AND name NOT LIKE '%..%'
        AND lower(name) LIKE '%.pdf'
    );
