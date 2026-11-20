import type { ReactNode } from "react";
import type { Metadata } from "next";
import { SandboxShell } from "./SandboxShell";

// A layout, not a page, so the provider inside SandboxShell survives every
// soft navigation within /sandbox — that's what lets a visitor add an
// obligation on one screen and find it in the register on the next.
export const metadata: Metadata = {
  title: "Sandbox — GED",
  description:
    "Încearcă GED pe un registru de conformitate complet, fără cont. Radar de expirări pentru SSM, ISCIR, PSI, EIP și autorizații.",
  // A seeded walkthrough has no business in an index: it would compete with
  // the real landing pages for the same queries.
  robots: { index: false, follow: true },
};

// The pages below read filters out of useSearchParams(); without this the
// segment would be a prerender candidate and Next would demand a Suspense
// boundary around every one of them.
export const dynamic = "force-dynamic";

export default function SandboxLayout({ children }: { children: ReactNode }) {
  return <SandboxShell>{children}</SandboxShell>;
}
