"use client";

// The chrome around every logged-in screen, and around the sandbox. One
// markup tree, three layouts: a labelled sidebar on a desk, an icon rail on
// a laptop, a top bar plus bottom tabs on a phone (see the media queries in
// app/globals.css).
//
// Every prop is a plain string or number, and icons arrive as keys rather
// than components, so a Server Component layout can render this without
// trying to serialise a function across the boundary. The nav highlights
// itself from usePathname rather than being told which item is active —
// that's the one thing a server layout genuinely can't know.

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Boxes,
  CircleDot,
  Download,
  List,
  Settings,
  Upload,
  Users,
  type LucideIcon,
} from "lucide-react";
import { TagGlyph } from "@/components/TagGlyph";

export type NavIconKey =
  | "today"
  | "register"
  | "subjects"
  | "report"
  | "import"
  | "team"
  | "settings";

const NAV_ICONS: Record<NavIconKey, LucideIcon> = {
  today: CircleDot,
  register: List,
  subjects: Boxes,
  report: Download,
  import: Upload,
  team: Users,
  settings: Settings,
};

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconKey;
  /** Rendered as a red pill beside the label — the overdue count on "Today". */
  badge?: number;
  badgeLabel?: string;
}

/** "Metallbau Weber GmbH" → "MW". Two letters is all the tile fits. */
export function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "–";
  return words
    .slice(0, 2)
    .map((w) => w.charAt(0).toLocaleUpperCase())
    .join("");
}

function isActive(pathname: string, href: string, rootHref: string): boolean {
  if (href === rootHref) return pathname === href || pathname === `${href}/`;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  rootHref,
  tenantName,
  sitesLabel,
  userName,
  roleLabel,
  nav,
  navLabel,
  banner,
  footer,
  children,
}: {
  /** The shell's home: "/dashboard", "/sandbox", "/de/sandbox"… */
  rootHref: string;
  tenantName: string;
  sitesLabel: string;
  userName: string;
  roleLabel: string;
  nav: NavItem[];
  navLabel: string;
  /** Demo / sandbox banner and the role switcher, above the page content. */
  banner?: ReactNode;
  /** Back-to-site, sign-out, language switcher — the bottom of the sidebar. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? rootHref;
  // Four tabs is what fits a phone's thumb reach; the nav is already
  // filtered by role, so a Viewer simply gets fewer.
  const tabs = nav.slice(0, 4);

  return (
    <div className="app">
      <aside className="app-side">
        <Link href={rootHref} className="app-brand">
          {/* The tag body defaults to --ink, which is this shell's own background. */}
          <TagGlyph color="var(--on-ink)" />
          GED
        </Link>

        <div className="app-tenant">
          <span className="ini" aria-hidden="true">
            {initialsOf(tenantName)}
          </span>
          <span className="tn">
            <span className="nm" title={tenantName}>
              {tenantName}
            </span>
            <span className="sub">{sitesLabel}</span>
          </span>
        </div>

        <nav className="app-nav" aria-label={navLabel}>
          {nav.map((item) => {
            const Icon = NAV_ICONS[item.icon];
            const on = isActive(pathname, item.href, rootHref);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                className={on ? "on" : undefined}
                aria-current={on ? "page" : undefined}
                title={item.label}
              >
                <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                <span className="nl">{item.label}</span>
                {item.badge ? (
                  <span className="badge" aria-label={item.badgeLabel}>
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="app-side-foot">
          <div className="app-user">
            <span className="ini" aria-hidden="true">
              {initialsOf(userName)}
            </span>
            <span className="uf">
              <span className="nm">{userName}</span>
              <span className="rl">{roleLabel}</span>
            </span>
          </div>
          {footer && <div className="app-side-links">{footer}</div>}
        </div>
      </aside>

      <header className="app-top">
        <Link href={rootHref} className="app-brand">
          {/* The tag body defaults to --ink, which is this shell's own background. */}
          <TagGlyph color="var(--on-ink)" />
        </Link>
        <span className="nm">{tenantName}</span>
      </header>

      <main className="app-main">
        <div className="app-main-in">
          {banner}
          {children}
        </div>
      </main>

      <nav className="app-tabs" aria-label={navLabel}>
        {tabs.map((item) => {
          const Icon = NAV_ICONS[item.icon];
          const on = isActive(pathname, item.href, rootHref);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className={on ? "on" : undefined}
              aria-current={on ? "page" : undefined}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              {item.label}
              {item.badge ? (
                <span className="badge" aria-label={item.badgeLabel}>
                  {item.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
