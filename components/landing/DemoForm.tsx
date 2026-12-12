"use client";

// "Book a demo": opens the visitor's mail app with a prefilled request to
// Verumsell, their address in the body. No backend, nothing stored.

import { useState, type FormEvent } from "react";
import { CONTACT_EMAIL } from "@/lib/landing/copy";

export function DemoForm({
  label,
  placeholder,
  button,
  subject,
  body,
}: {
  label: string;
  placeholder: string;
  button: string;
  subject: string;
  body: string;
}) {
  const [email, setEmail] = useState("");
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + email)}`;
    window.location.href = href;
    // Analytics (GTM) can count this as a demo request.
    (window as unknown as { dataLayer?: unknown[] }).dataLayer?.push({ event: "demo_request" });
  }
  return (
    <form className="lp-demo-form" onSubmit={onSubmit}>
      <label htmlFor="lp-demo-email" className="lp-sr">
        {label}
      </label>
      <input
        id="lp-demo-email"
        type="email"
        autoComplete="email"
        placeholder={placeholder}
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit" className="lp-btn lp-btn-lg">
        {button}
      </button>
    </form>
  );
}
