import { redirect } from "next/navigation";
import { AppError, DemoReadOnlyError, ForbiddenError, NotFoundError, ValidationError } from "@/lib/errors";
import { createTranslator, type Locale } from "@/lib/i18n";

/** Shared across every server action file — the mapping from an AppError to what the user sees. */
export function friendlyMessage(err: unknown, locale: Locale = "en"): string {
  const t = createTranslator(locale);
  if (err instanceof DemoReadOnlyError) return t("error.demoReadOnly");
  if (err instanceof ForbiddenError) return t("error.forbidden");
  if (err instanceof NotFoundError) return t("error.notFound");
  if (err instanceof ValidationError) return err.message;
  return t("error.generic");
}

/**
 * Only known AppError subclasses redirect to a friendly inline message —
 * anything else (including Next's own internal redirect() signal, which
 * this function must never intercept) is rethrown so the framework and any
 * real error boundary still see it.
 */
export function handleActionError(err: unknown, backTo: string, locale: Locale = "en"): never {
  if (err instanceof AppError) {
    redirect(`${backTo}?error=${encodeURIComponent(friendlyMessage(err, locale))}`);
  }
  throw err;
}
