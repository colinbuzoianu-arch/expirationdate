// Where the "Unsubscribe" link in the Monday digest lands. Public — no
// sign-in — because the link is opened from a mail app; the signed token is
// what proves which person it is for. The language comes from the link
// (the tenant's language when the email was built).

import type { Metadata } from "next";
import { TagGlyph } from "@/components/TagGlyph";
import { createTranslator, type Locale } from "@/lib/i18n";
import { verifyDigestToken } from "@/lib/digest/token";
import { setDigestAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false, follow: false } };

const LOCALES: readonly string[] = ["en", "ro", "de"];

export default function DigestUnsubscribePage({
  searchParams,
}: {
  searchParams: { token?: string; lang?: string; state?: string };
}) {
  const locale = (LOCALES.includes(searchParams.lang ?? "") ? searchParams.lang : "en") as Locale;
  const t = createTranslator(locale);
  const token = searchParams.token ?? "";
  const valid = verifyDigestToken(token) !== null;
  const state = valid ? searchParams.state : "invalid";

  let title: string;
  let body: string | null = null;
  let subscribeNext: "0" | "1" | null = null;
  let buttonLabel = "";

  if (state === "invalid") {
    title = t("digest.invalid");
  } else if (state === "error") {
    title = t("error.generic");
    subscribeNext = "0";
    buttonLabel = t("digest.unsub.confirm");
  } else if (state === "unsubscribed") {
    title = t("digest.unsub.title");
    body = t("digest.unsub.body");
    subscribeNext = "1";
    buttonLabel = t("digest.unsub.undo");
  } else if (state === "resubscribed") {
    title = t("digest.resub.title");
    body = t("digest.resub.body");
  } else {
    title = t("digest.unsub.confirmTitle");
    body = t("digest.unsub.body");
    subscribeNext = "0";
    buttonLabel = t("digest.unsub.confirm");
  }

  return (
    <main className="digest-page" lang={locale}>
      <div className="digest-box">
        <p className="digest-brand">
          <TagGlyph />
          GED
        </p>
        <h1>{title}</h1>
        {body && <p>{body}</p>}
        {subscribeNext && (
          <form action={setDigestAction}>
            <input type="hidden" name="token" value={token} />
            <input type="hidden" name="lang" value={locale} />
            <input type="hidden" name="subscribe" value={subscribeNext} />
            <button type="submit" className={subscribeNext === "0" ? "btn" : "btn btn-ghost"}>
              {buttonLabel}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
