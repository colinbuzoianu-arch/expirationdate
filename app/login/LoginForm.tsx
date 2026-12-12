"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { createTranslator, type Locale } from "@/lib/i18n";

/** The Microsoft logo's four squares — drawn, not a brand asset file. */
function MicrosoftMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true">
      <rect x="1" y="1" width="9" height="9" fill="#f25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7fba00" />
      <rect x="1" y="11" width="9" height="9" fill="#00a4ef" />
      <rect x="11" y="11" width="9" height="9" fill="#ffb900" />
    </svg>
  );
}

export function LoginForm({ locale, microsoft, authError }: { locale: Locale; microsoft: boolean; authError: boolean }) {
  const t = createTranslator(locale);
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "magicLink">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(authError ? t("login.error.auth") : null);

  // A team invitation links here as /login?invite=1&email=… : fill in the
  // address and open the magic-link form, so the invitee has one button to
  // press. Read from window rather than useSearchParams so /login stays a
  // static page (useSearchParams would demand a Suspense boundary).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const invited = params.get("email");
    if (invited) setEmail(invited);
    if (params.get("invite") === "1") setMode("magicLink");
  }, []);

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setStatus("error");
      setError(signInError.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  async function handleMagicLinkSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError(null);

    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback`,
      },
    });

    if (signInError) {
      setStatus("error");
      setError(signInError.message);
      return;
    }
    setStatus("sent");
  }

  async function handleMicrosoft() {
    setStatus("sending");
    setError(null);
    const supabase = createClient();
    // Microsoft Entra ID (Azure AD) through Supabase Auth. The callback is the
    // same as the magic link's, so the User row and the onboarding redirect
    // happen in one place (app/auth/callback).
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "azure",
      options: {
        scopes: "email openid profile",
        redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? window.location.origin}/auth/callback`,
      },
    });
    if (oauthError) {
      setStatus("error");
      setError(t("login.error.auth"));
    }
  }

  function switchMode(next: "password" | "magicLink") {
    setMode(next);
    setStatus("idle");
    setError(null);
  }

  return (
    <div className="dash" style={{ minHeight: "100vh", display: "flex", alignItems: "center" }}>
      <div className="wrap" style={{ maxWidth: 420 }}>
        <h1 className="dash-title" style={{ marginBottom: 20, color: "var(--ink)" }}>
          {t("login.title")}
        </h1>

        {microsoft && status !== "sent" && (
          <>
            <button type="button" className="btn btn-ghost login-ms" onClick={handleMicrosoft} disabled={status === "sending"}>
              <MicrosoftMark />
              {t("login.microsoft")}
            </button>
            <div className="login-or">
              <span>{t("login.or")}</span>
            </div>
          </>
        )}

        {status === "sent" ? (
          <p className="mono" style={{ color: "var(--muted)" }}>
            {t("login.sent", { email })}
          </p>
        ) : mode === "password" ? (
          <form onSubmit={handlePasswordSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              required
              className="field-input"
              placeholder={t("team.invite.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label={t("login.emailLabel")}
            />
            <input
              type="password"
              required
              className="field-input"
              placeholder={t("login.passwordLabel")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label={t("login.passwordLabel")}
            />
            <button className="btn" type="submit" disabled={status === "sending"}>
              {status === "sending" ? t("login.submitting") : t("login.submit")}
            </button>
            {error && (
              <p className="mono" style={{ color: "var(--overdue)", fontSize: 13 }}>
                {error}
              </p>
            )}
            <button
              type="button"
              className="mono"
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: 13, padding: 0, textAlign: "left" }}
              onClick={() => switchMode("magicLink")}
            >
              {t("login.useMagic")}
            </button>
          </form>
        ) : (
          <form onSubmit={handleMagicLinkSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              required
              className="field-input"
              placeholder={t("team.invite.emailPlaceholder")}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label={t("login.emailLabel")}
            />
            <button className="btn" type="submit" disabled={status === "sending"}>
              {status === "sending" ? t("login.sending") : t("login.sendLink")}
            </button>
            {error && (
              <p className="mono" style={{ color: "var(--overdue)", fontSize: 13 }}>
                {error}
              </p>
            )}
            <button
              type="button"
              className="mono"
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--muted)", fontSize: 13, padding: 0, textAlign: "left" }}
              onClick={() => switchMode("password")}
            >
              {t("login.usePassword")}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
