"use client";

import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/app/components/brand/logo";
import { SignOutButton } from "@/app/components/auth/sign-out-button";
import { NavLinks } from "@/app/components/shell/nav-links";

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function SidebarBody({ userName, onNavigate }: { userName: string; onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <Logo className="px-2 py-1" />
      <div className="mt-8">
        <NavLinks menu="tenant" onNavigate={onNavigate} />
      </div>
      <div className="mt-auto rounded-2xl bg-white/50 p-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#9fcace] text-xs font-bold text-[#0e2f33]">
            {initialsOf(userName)}
          </span>
          <p className="min-w-0 truncate text-sm font-semibold">{userName}</p>
        </div>
        <div className="mt-3 [&>button]:w-full [&>button]:justify-center">
          <SignOutButton />
        </div>
      </div>
    </div>
  );
}

export function PortalShell({ userName, children }: { userName: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);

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
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(135deg,#b9d9d9_0%,#dcebe8_45%,#d3d6ee_100%)] p-3 text-[var(--k-ink)] sm:p-6 lg:p-8">
      <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#7fc4c4]/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-[#a9a8ec]/40 blur-3xl" />

      <div className="relative z-10 mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-7xl overflow-hidden rounded-[2rem] border border-white/70 bg-white/35 shadow-2xl backdrop-blur-2xl sm:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-4rem)]">
        <aside className="hidden w-60 shrink-0 border-r border-white/60 bg-white/30 p-5 lg:block">
          <SidebarBody userName={userName} />
        </aside>

        <div className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mb-5 flex items-center justify-between lg:hidden">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              aria-expanded={open}
              aria-controls="portal-menu"
              className="grid h-10 w-10 place-items-center rounded-full bg-white/60 transition hover:bg-white/80"
            >
              <Menu size={20} />
            </button>
            <Logo size={30} />
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#9fcace] text-xs font-bold text-[#0e2f33]">
              {initialsOf(userName)}
            </span>
          </div>
          {children}
        </div>
      </div>

      <div inert={!open} className={`fixed inset-0 z-40 lg:hidden ${open ? "" : "pointer-events-none"}`}>
        <div
          onClick={close}
          className={`absolute inset-0 bg-[var(--k-frame)]/50 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
        />
        <aside
          id="portal-menu"
          className={`absolute inset-y-0 left-0 w-72 max-w-[85%] bg-[#e8f2f0] p-4 shadow-xl transition-transform duration-200 ${
            open ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full text-[var(--k-ink)]/70 transition hover:bg-white/60"
          >
            <X size={18} />
          </button>
          <SidebarBody userName={userName} onNavigate={close} />
        </aside>
      </div>
    </div>
  );
}