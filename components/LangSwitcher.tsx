"use client";

import { usePathname, useRouter } from "next/navigation";
import { LOCALE_COOKIE } from "@/lib/i18n/detect";

const LOCALES = ["en", "ro", "de"] as const;
type Locale = (typeof LOCALES)[number];
const LABEL: Record<Locale, string> = { en: "EN", ro: "RO", de: "DE" };

// English is unprefixed (lives at "/"); ro/de are prefixed. Swapping locale
// means stripping/inserting that one possible leading segment, not shifting
// a fixed [lang] slot — see middleware.ts for why this repo uses that shape.
function pathForLocale(pathname: string, target: Locale): string {
  const segs = pathname.replace(/^\//, "").split("/").filter(Boolean);
  const hasLocale = segs[0] === "ro" || segs[0] === "de";
  const rest = hasLocale ? segs.slice(1) : segs;
  const next = target === "en" ? rest : [target, ...rest];
  return "/" + next.join("/");
}

export function LangSwitcher({
  current,
  variant = "light",
}: {
  current: Locale;
  /** "dark" for the footer, which sits on --ink. */
  variant?: "light" | "dark";
}) {
  const pathname = usePathname();
  const router = useRouter();

  function switchTo(l: Locale) {
    if (l === current) return;
    document.cookie = `${LOCALE_COOKIE}=${l};path=/;max-age=31536000;samesite=lax`;
    router.push(pathForLocale(pathname, l));
  }

  return (
    <span className={variant === "dark" ? "langs langs-dark" : "langs"} role="group" aria-label="Language">
      {LOCALES.map((l, i) => (
        <span key={l} className="lang-item">
          {i > 0 && <span aria-hidden="true">·</span>}
          <button
            type="button"
            onClick={() => switchTo(l)}
            aria-current={l === current ? "true" : undefined}
          >
            {LABEL[l]}
          </button>
        </span>
      ))}
    </span>
  );
}
