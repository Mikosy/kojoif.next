"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navs, type NavKey } from "@/config/nav";

type NavLinksProps = { menu: NavKey; onNavigate?: () => void };

// Home items match only their own page, except that a tenant's charge pages belong to their Dashboard.
function isActive(pathname: string, href: string) {
  if (href === "/dashboard") return pathname === href;
  if (href === "/portal") return pathname === href || pathname.startsWith("/portal/charges");
  return pathname.startsWith(href);
}

export function NavLinks({ menu, onNavigate }: NavLinksProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className="flex flex-col gap-1">
      {navs[menu].map(({ label, href, icon: Icon, ready }) => {
        const active = isActive(pathname, href);
        const base = "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition";

        if (!ready) {
          return (
            <span
              key={href}
              aria-disabled="true"
              className={`${base} cursor-not-allowed text-[var(--k-ink)]/35`}
            >
              <Icon size={18} />
              {label}
              <span className="ml-auto rounded-full bg-[var(--k-brand-soft)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--k-ink)]/45">
                Soon
              </span>
            </span>
          );
        }

        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`${base} ${
              active
                ? "bg-[var(--k-primary)] text-[var(--k-on-primary)] shadow-sm"
                : "text-[var(--k-ink)]/70 hover:bg-[var(--k-brand-soft)] hover:text-[var(--k-ink)]"
            }`}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}