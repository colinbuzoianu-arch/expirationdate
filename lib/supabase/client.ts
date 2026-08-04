import { createBrowserClient } from "@supabase/ssr";

/**
 * The login form only (magic-link sign-in). Every other read or write in the
 * app goes through lib/data/*, never through a client-side Supabase call.
 */
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
