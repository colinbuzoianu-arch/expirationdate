import type { Metadata } from "next";
import Script from "next/script";
import { headers } from "next/headers";
import "./globals.css";
import { PAGE_LANG_HEADER, isSiteLocale } from "@/lib/i18n/detect";

const BASE_URL = "https://getexpirationdate.com";
const GTM_ID = "GTM-KWWCBNHG";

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

/** The page's language from the middleware (lib/i18n/detect.ts); English elsewhere. */
function pageLang(): string {
  const lang = headers().get(PAGE_LANG_HEADER);
  return isSiteLocale(lang) ? lang : "en";
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang={pageLang()}>
      <head>
        <Script id="gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${GTM_ID}');`}
        </Script>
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
      <body>
        <noscript>
          <iframe
            src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}
