import type { Metadata } from "next";
import "./globals.css";

const BASE_URL = "https://getexpirationdate.com";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "GED — Get Expiration Date | Safety & health compliance, on time",
  description:
    "GED is the live expiry radar for safety & health obligations — training, PPE, equipment, chemicals, permits — with alerts before anything lapses and an audit-ready record in one click.",
  icons: {
    icon: "/favicon.svg",
  },
  alternates: {
    canonical: `${BASE_URL}/`,
    languages: {
      en: `${BASE_URL}/`,
      ro: `${BASE_URL}/ro`,
      de: `${BASE_URL}/de`,
      "x-default": `${BASE_URL}/`,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700;800&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
