"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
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
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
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
          </form>
        )}
      </div>
    </div>
  );
}
