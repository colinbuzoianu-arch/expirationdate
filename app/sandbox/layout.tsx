import type { ReactNode } from "react";
import { SandboxShell } from "@/app/sandbox/_views/SandboxShell";
import { sandboxMetadata } from "@/app/sandbox/_views/metadata";

// The Romanian sandbox. Live outreach links point at /sandbox, so this
// prefix must keep its exact URL and behaviour.
//
// A layout, not a page, so the provider inside SandboxShell survives every
// soft navigation within this prefix — that's what lets a visitor add an
// obligation on one screen and find it in the register on the next.
export const metadata = sandboxMetadata("ro");

// The pages below read filters out of useSearchParams(); without this the
// segment would be a prerender candidate and Next would demand a Suspense
// boundary around every one of them.
export const dynamic = "force-dynamic";

export default function SandboxLayout({ children }: { children: ReactNode }) {
  return <SandboxShell locale="ro">{children}</SandboxShell>;
}
