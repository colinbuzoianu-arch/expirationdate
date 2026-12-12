import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { upsertUserFromAuth, listMembershipsForUser } from "@/lib/data/tenants";

/**
 * Magic-link and Microsoft (OAuth) exchange. The app User row is upserted here, in exactly one
 * place — never scattered across the app (see the comment on
 * upsertUserFromAuth). The Supabase auth uid becomes the User.id directly.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      await upsertUserFromAuth(
        data.user.id,
        data.user.email ?? "",
        // Magic-link users carry "name"; Microsoft (Azure) sign-ins carry "full_name".
        ((data.user.user_metadata?.name ?? data.user.user_metadata?.full_name) as string | undefined) ?? null
      );

      const memberships = await listMembershipsForUser(data.user.id);
      const target = memberships.length > 0 ? "/dashboard" : "/onboarding";
      return NextResponse.redirect(`${origin}${target}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth`);
}
