-- Storage-level RLS on storage.objects for the "evidence" bucket. This is
-- separate from the RLS on our own application tables (see the *_rls
-- migration) and is the ONLY gate a browser upload passes through — the
-- client uploads directly to Supabase Storage using the visitor's own
-- session, never routed through our Next.js server, so this policy has to
-- be correct on its own.
--
-- CORRECTED from the brief's draft: the brief's subquery picked one tenant
-- per user via "... LIMIT 1", which breaks for any user who belongs to more
-- than one tenant (e.g. the same person as ADMIN on their own tenant and a
-- member of a demo tenant) — it would arbitrarily lock them out of
-- whichever tenant the subquery didn't happen to return. Using IN against
-- all of the caller's memberships fixes that, and Membership already has
-- tenantId directly, so the join through Tenant was unnecessary too.
--
-- NOTE: this checks tenant membership only, not role. A VIEWER's browser
-- session can technically write a file into their own tenant's storage
-- path even though lib/data's mutate() would refuse to let them create the
-- corresponding Evidence row afterward. That's an orphaned, invisible file
-- in their OWN tenant's folder — not a cross-tenant leak — and matches what
-- was asked for here. Tightening this to role-aware policies is a future
-- change, not a silent addition now.

CREATE POLICY "tenant_upload" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'evidence' AND
    (storage.foldername(name))[1] = 'tenants' AND
    (storage.foldername(name))[2] IN (
      SELECT m."tenantId" FROM public."Membership" m WHERE m."userId" = auth.uid()::text
    )
  );

CREATE POLICY "tenant_read" ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'evidence' AND
    (storage.foldername(name))[1] = 'tenants' AND
    (storage.foldername(name))[2] IN (
      SELECT m."tenantId" FROM public."Membership" m WHERE m."userId" = auth.uid()::text
    )
  );
