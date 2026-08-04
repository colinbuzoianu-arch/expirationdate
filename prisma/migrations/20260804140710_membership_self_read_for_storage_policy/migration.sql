-- The evidence_storage_policies migration's policies on storage.objects
-- read from public."Membership" to resolve the caller's tenant(s). That
-- subquery runs as the "authenticated" Postgres role — the same role the
-- earlier *_rls migration deliberately REVOKEd all access from (defense in
-- depth: application tables are meant to be reached only through Prisma as
-- the postgres role, never queried directly by a client). Storage policy
-- evaluation is a genuine, narrow exception to that: it needs to read a
-- user's OWN membership rows to scope file access, so this grants exactly
-- that — SELECT restricted by RLS to rows where the row's own userId
-- matches the caller. It does not expose any other user's memberships, and
-- it does not touch Tenant, Obligation, Evidence, or AuditLog.
--
-- Without this, every storage read/upload attempt by a real authenticated
-- user fails with "permission denied for table Membership" — caught by
-- testing sign-in as the DE demo user before assuming the policy worked.

GRANT SELECT ON public."Membership" TO authenticated;

CREATE POLICY "own_memberships_readable" ON public."Membership" FOR SELECT
  TO authenticated
  USING ("userId" = auth.uid()::text);
