import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * For server components and server actions. Server components can't write
 * cookies (Next throws), so setAll swallows that case — the session refresh
 * in middleware.ts already re-issues cookies on every request that matters,
 * so a missed write here from a pure render is harmless.
 */
export function createClient() {
  const cookieStore = cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component during rendering.
          }
        },
      },
    }
  );
}
