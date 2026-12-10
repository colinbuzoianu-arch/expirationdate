import type { ReactNode } from "react";
import { SandboxShell } from "@/app/sandbox/_views/SandboxShell";
import { sandboxMetadata } from "@/app/sandbox/_views/metadata";

// The English sandbox: the SAME German company as /de/sandbox, in English.
// GED has no US/UK legal catalogue, so there is no US company to show.
//
// A layout, not a page, so the provider inside SandboxShell survives every
// soft navigation within this prefix — that's what lets a visitor add an
// obligation on one screen and find it in the register on the next.
export const metadata = sandboxMetadata("en");

// The pages below read filters out of useSearchParams(); without this the
// segment would be a prerender candidate and Next would demand a Suspense
// boundary around every one of them.
export const dynamic = "force-dynamic";

export default function SandboxLayout({ children }: { children: ReactNode }) {
  return <SandboxShell locale="en">{children}</SandboxShell>;
}
