// The picture shown when a GED link is shared (LinkedIn, WhatsApp, Slack…):
// the ink background, the tag mark, the headline in the page's language.

import { ImageResponse } from "next/og";
import { LANDING_COPY, type LandingLocale } from "./copy";
import { CHECK_COPY } from "./check-copy";

export const OG_SIZE = { width: 1200, height: 630 };

export function landingOgImage(locale: LandingLocale) {
  const c = LANDING_COPY[locale];
  return ogImage(c.hero.h1a, c.hero.h1b, c.hero.eyebrow);
}

/** The free check's share picture: its question as the headline. */
export function checkOgImage(locale: LandingLocale) {
  const c = CHECK_COPY[locale];
  return ogImage(c.hero.h1, "", c.hero.eyebrow);
}

function ogImage(lead: string, accent: string, eyebrow: string) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#16211C",
          backgroundImage: "radial-gradient(circle at 85% 10%, rgba(46,158,91,0.35), rgba(22,33,28,0) 55%)",
          color: "#EAEDE7",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <svg width="64" height="64" viewBox="0 0 64 64">
            <path
              fillRule="evenodd"
              fill="#EAEDE7"
              d="M27 13 L44 13 C47.87 13 51 16.13 51 20 L51 44 C51 47.87 47.87 51 44 51 L20 51 C16.13 51 13 47.87 13 44 L13 27 L27 13 Z M25.5 22.5 A3 3 0 1 0 19.5 22.5 A3 3 0 1 0 25.5 22.5 Z"
            />
            <circle cx="37.5" cy="37" r="6.8" fill="#2E9E5B" />
          </svg>
          <span style={{ fontSize: 40, fontWeight: 800 }}>GED</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 76, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>
            <span style={{ marginRight: 20 }}>{lead}</span>
            {accent ? <span style={{ color: "#2E9E5B" }}>{accent}</span> : null}
          </div>
          <div style={{ fontSize: 30, color: "#C9D1CB" }}>{eyebrow}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#9AA79F" }}>
          <span>getexpirationdate.com</span>
          <span>RO · DE · EN</span>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
