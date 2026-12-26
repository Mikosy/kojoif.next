"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";

export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    try {
      await fetch("/api/auth/sign-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } finally {
      router.push("/sign-in");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className="inline-flex items-center gap-2 rounded-full bg-[var(--k-card)] px-4 py-2 text-sm font-medium text-[var(--k-ink)] shadow-sm transition hover:shadow disabled:opacity-60"
    >
      {pending ? <Loader2 size={15} className="animate-spin" /> : <LogOut size={15} />}
      Sign out
    </button>
  );
}