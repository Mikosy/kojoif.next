"use client";

import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";

export function ResendVerification({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function resend() {
    setStatus("sending");
    try {
      const res = await fetch("/api/auth/send-verification-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, callbackURL: "/portal" }),
      });
      setStatus(res.ok ? "sent" : "error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={resend}
        disabled={status === "sending" || status === "sent"}
        className="inline-flex items-center gap-2 rounded-full bg-[var(--k-primary)] px-5 py-2.5 text-sm font-semibold text-[var(--k-on-primary)] transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
      >
        {status === "sending" ? <Loader2 size={15} className="animate-spin" /> : <MailCheck size={15} />}
        {status === "sent" ? "Email sent" : "Resend verification email"}
      </button>
      {status === "sent" && (
        <p className="mt-2 text-xs text-[var(--k-ink)]/60">Check your inbox (and spam folder) for the link.</p>
      )}
      {status === "error" && (
        <p role="alert" className="mt-2 text-xs text-[var(--k-ink)]/70">
          Could not send the email. Please try again in a minute.
        </p>
      )}
    </div>
  );
}