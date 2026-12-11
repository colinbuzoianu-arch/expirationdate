"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"password" | "magicLink">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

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

  function switchMode(next: "password" | "magicLink") {
    setMode(next);
    setStatus("idle");
    setError(null);
  }

  return (
    <div className="dash" style={{ minHeight: "100vh", display: "flex", alignItems: "center" }}>
      <div className="wrap" style={{ maxWidth: 420 }}>
        <h1 className="dash-title" style={{ marginBottom: 20 }}>
          Sign in
        </h1>

        {status === "sent" ? (
          <p className="mono" style={{ color: "var(--muted)" }}>
            Check your email — we sent a sign-in link to {email}.
          </p>
        ) : mode === "password" ? (
          <form onSubmit={handlePasswordSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Work email"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Password"
            />
            <button className="btn" type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Signing in…" : "Sign in"}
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
              Use a magic link instead →
            </button>
          </form>
        ) : (
          <form onSubmit={handleMagicLinkSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="email"
              required
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-label="Work email"
            />
            <button className="btn" type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send magic link"}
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
              ← Use a password instead
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
