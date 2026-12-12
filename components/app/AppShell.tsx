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

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Boxes,
  CalendarDays,
  CircleDot,
  Ellipsis,
  Download,
  List,
  ScanLine,
  Settings,
  ShieldCheck,
  Upload,
  Users,
  type LucideIcon,
} from "lucide-react";
import { TagGlyph } from "@/components/TagGlyph";

export type NavIconKey =
  | "today"
  | "register"
  | "scan"
  | "subjects"
  | "calendar"
  | "report"
  | "import"
  | "team"
  | "privacy"
  | "settings";

const NAV_ICONS: Record<NavIconKey, LucideIcon> = {
  today: CircleDot,
  register: List,
  scan: ScanLine,
  subjects: Boxes,
  calendar: CalendarDays,
  report: Download,
  import: Upload,
  team: Users,
  privacy: ShieldCheck,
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
  moreLabel,
  bell,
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
  /** The phone's overflow tab, shown when there are more than four items. */
  moreLabel: string;
  /** Notifications: a row above the nav on a desk, an icon in the phone's top bar. */
  bell?: { href: string; label: string; count: number; countLabel: string };
  /** Demo / sandbox banner and the role switcher, above the page content. */
  banner?: ReactNode;
  /** Back-to-site, sign-out, language switcher — the bottom of the sidebar. */
  footer?: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? rootHref;
  // Four tabs is what fits a phone's thumb reach. With more items than that,
  // the fourth tab becomes "More" and opens the rest — otherwise everything
  // past the fourth (team, settings, import…) would be unreachable on a phone.
  const overflow = nav.length > 4;
  const tabs = overflow ? nav.slice(0, 3) : nav;
  const rest = overflow ? nav.slice(3) : [];
  const restActive = rest.some((item) => isActive(pathname, item.href, rootHref));

  // The shell survives client-side navigation, so the "More" sheet would stay
  // open over the next page; close it whenever the route changes.
  const moreRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    moreRef.current?.removeAttribute("open");
  }, [pathname]);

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
          {bell && (
            <Link
              href={bell.href}
              prefetch={false}
              className={`app-bell-row${isActive(pathname, bell.href, rootHref) ? " on" : ""}`}
              aria-current={isActive(pathname, bell.href, rootHref) ? "page" : undefined}
              title={bell.label}
            >
              <Bell size={17} strokeWidth={1.8} aria-hidden="true" />
              <span className="nl">{bell.label}</span>
              {bell.count > 0 ? (
                <span className="badge" aria-label={bell.countLabel}>
                  {bell.count}
                </span>
              ) : null}
            </Link>
          )}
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
        {bell && (
          <Link href={bell.href} prefetch={false} className="app-top-bell" aria-label={bell.count > 0 ? `${bell.label} · ${bell.countLabel}` : bell.label}>
            <Bell size={20} strokeWidth={1.8} aria-hidden="true" />
            {bell.count > 0 ? <span className="dot" aria-hidden="true" /> : null}
          </Link>
        )}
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
        {overflow && (
          <details ref={moreRef} className={`app-more${restActive ? " on" : ""}`}>
            <summary>
              <Ellipsis size={20} strokeWidth={1.8} aria-hidden="true" />
              {moreLabel}
            </summary>
            <div className="app-more-menu">
              {rest.map((item) => {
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
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </details>
        )}
      </nav>
    </div>
  );
}
