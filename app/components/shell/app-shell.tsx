"use client";

import { useEffect, useState } from "react";
import { Menu, Moon, Sun, X } from "lucide-react";
import { Logo } from "@/app/components/brand/logo";
import { SignOutButton } from "@/app/components/auth/sign-out-button";
import { NavLinks } from "@/app/components/shell/nav-links";
import type { NavKey } from "@/config/nav";

export type Theme = "light" | "dark";

type AppShellProps = {
  menu: NavKey;
  userName: string;
  workspaceName: string;
  initialTheme: Theme;
  children: React.ReactNode;
};

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function ThemeToggle({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className="flex w-full items-center justify-between rounded-full bg-[var(--k-card)] px-4 py-2 text-sm font-medium text-[var(--k-ink)] shadow-sm transition hover:shadow"
    >
      <span className="flex items-center gap-2">
        {dark ? <Moon size={15} /> : <Sun size={15} />}
        {dark ? "Dark" : "Light"}
      </span>
      <span
        className={`relative h-5 w-9 rounded-full transition-colors ${
          dark ? "bg-[var(--k-primary)]" : "bg-[var(--k-ink)]/20"
        }`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-[var(--k-card)] shadow transition-all ${
            dark ? "left-[1.1rem]" : "left-0.5"
          }`}
        />
      </span>
    </button>
  );
}

type SidebarBodyProps = Pick<AppShellProps, "menu" | "userName" | "workspaceName"> & {
  theme: Theme;
  onToggleTheme: () => void;
  onNavigate?: () => void;
};

function SidebarBody({
  menu,
  userName,
  workspaceName,
  theme,
  onToggleTheme,
  onNavigate,
}: SidebarBodyProps) {
  return (
    <div className="flex h-full flex-col">
      <Logo className="px-2 py-1" />

      <p className="mt-7 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--k-ink)]/40">
        Menu
      </p>
      <div className="mt-2 overflow-y-auto">
        <NavLinks menu={menu} onNavigate={onNavigate} />
      </div>

      <div className="mt-auto rounded-2xl bg-[var(--k-brand-soft)] p-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#9fcace] text-xs font-bold text-[#0e2f33]">
            {getInitials(userName)}
          </span>
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-semibold">{userName}</p>
            <p className="truncate text-xs text-[var(--k-ink)]/55">{workspaceName}</p>
          </div>
        </div>
        <div className="mt-3 space-y-2">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <div className="[&>button]:w-full [&>button]:justify-center">
            <SignOutButton />
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({
  menu,
  userName,
  workspaceName,
  initialTheme,
  children,
}: AppShellProps) {
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(initialTheme);

  function toggleTheme() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setTheme(next);
    // Remembered for a year; the server reads it so the page loads in the right theme.
    document.cookie = `kojoif-theme=${next}; path=/; max-age=31536000; samesite=lax`;
  }

  // While the drawer is open: Escape closes it and the page behind does not scroll.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div
      data-theme={theme}
      className="relative min-h-screen bg-[var(--k-bg)] text-[var(--k-ink)] transition-colors duration-200"
    >
      <div className="k-pattern" aria-hidden="true" />

      <div className="relative z-10 mx-auto flex max-w-[90rem] gap-5 p-3 sm:p-5">
        {/* Desktop sidebar */}
        <aside className="sticky top-5 hidden h-[calc(100dvh-2.5rem)] w-64 shrink-0 rounded-3xl border border-[var(--k-ink)]/10 bg-[var(--k-card)] p-4 shadow-sm lg:block">
          <SidebarBody
            menu={menu}
            userName={userName}
            workspaceName={workspaceName}
            theme={theme}
            onToggleTheme={toggleTheme}
          />
        </aside>

        <div className="min-w-0 flex-1">
          {/* Mobile top bar */}
          <div className="sticky top-3 z-30 mb-4 flex items-center justify-between rounded-full border border-[var(--k-ink)]/10 bg-[var(--k-card)]/90 px-3 py-2 shadow-sm backdrop-blur lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="mobile-menu"
              className="grid h-10 w-10 place-items-center rounded-full text-[var(--k-ink)] transition hover:bg-[var(--k-brand-soft)]"
            >
              <Menu size={20} />
            </button>
            <Logo size={30} />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="grid h-10 w-10 place-items-center rounded-full text-[var(--k-ink)] transition hover:bg-[var(--k-brand-soft)]"
            >
              {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
            </button>
          </div>

          {children}
        </div>

        {/* Mobile drawer */}
        <div
          inert={!open}
          className={`fixed inset-0 z-40 lg:hidden ${open ? "" : "pointer-events-none"}`}
        >
          <div
            onClick={close}
            className={`absolute inset-0 bg-[var(--k-frame)]/50 transition-opacity duration-200 ${
              open ? "opacity-100" : "opacity-0"
            }`}
          />
          <aside
            id="mobile-menu"
            className={`absolute inset-y-0 left-0 w-72 max-w-[85%] bg-[var(--k-card)] p-4 shadow-xl transition-transform duration-200 ${
              open ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-[var(--k-ink)]/70 transition hover:bg-[var(--k-brand-soft)]"
            >
              <X size={18} />
            </button>
            <SidebarBody
              menu={menu}
              userName={userName}
              workspaceName={workspaceName}
              theme={theme}
              onToggleTheme={toggleTheme}
              onNavigate={close}
            />
          </aside>
        </div>
      </div>
    </div>
  );
}