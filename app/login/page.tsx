// Sign-in. A server wrapper so the form speaks the visitor's language (the
// site's rule: their chosen language, else their country, else English) and
// shows "Continue with Microsoft" only once Microsoft sign-in is configured
// in Supabase (AUTH_MICROSOFT=1 on the server; see CLAUDE.md).

import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, detectSiteLocale } from "@/lib/i18n/detect";
import { LoginForm } from "./LoginForm";

export const dynamic = "force-dynamic";

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  const locale = detectSiteLocale({
    cookie: cookies().get(LOCALE_COOKIE)?.value,
    country: headers().get("x-vercel-ip-country"),
  });
  return <LoginForm locale={locale} microsoft={process.env.AUTH_MICROSOFT === "1"} authError={searchParams.error === "auth"} />;
}
