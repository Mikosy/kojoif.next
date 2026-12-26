"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, KeyRound, Mail, LockKeyhole, Eye, EyeOff, Loader2, User } from "lucide-react";
import { signIn, signUp } from "@/lib/auth-client";

export type Role = "landlord" | "tenant";
type Mode = "signin" | "signup";

const field =
  "w-full rounded-full border border-transparent bg-white py-3.5 pl-11 pr-4 text-sm text-[var(--k-ink)] shadow-sm outline-none transition placeholder:text-[var(--k-ink)]/40 focus:border-[var(--k-primary)] focus:ring-4 focus:ring-[var(--k-brand)]/40";

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

export function SignInForm({ initialRole }: { initialRole: Role }) {
  const router = useRouter();
  const [role, setRole] = useState<Role>(initialRole);
  const [mode, setMode] = useState<Mode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = role === "landlord" ? "/dashboard" : "/portal";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (mode === "signup") {
        const res = await signUp.email({
          name: name.trim() || (role === "landlord" ? "Landlord" : "Tenant"),
          email: email.trim(),
          password,
          callbackURL: nextPath,
        });
        if (res.error) {
          setError(res.error.message ?? "Could not create your account.");
          return;
        }
      } else {
        const res = await signIn.email({ email: email.trim(), password, callbackURL: nextPath });
        if (res.error) {
          setError(res.error.message ?? "Invalid email or password.");
          return;
        }
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setGoogleLoading(true);
    try {
      const res = await signIn.social({ provider: "google", callbackURL: nextPath });
      if (res.error) setError("Google sign-in is not set up yet. Use email and password for now.");
    } catch {
      setError("Google sign-in is not set up yet. Use email and password for now.");
    } finally {
      setGoogleLoading(false);
    }
  }

  const roles = [
    { id: "landlord" as const, label: "As a Landlord", Icon: Building2 },
    { id: "tenant" as const, label: "As a Tenant", Icon: KeyRound },
  ];

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-center text-3xl font-bold tracking-tight text-[var(--k-ink)]">
        {mode === "signin" ? "Sign in" : "Create account"}
      </h1>
      <p className="mt-2 text-center text-sm text-[var(--k-ink)]/60">
        {role === "landlord"
          ? "Rooms, leases, rent and repairs in one calm place."
          : "See what you owe, upload proof and report faults."}
      </p>

      <div
        role="radiogroup"
        aria-label="Account type"
        className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-white/70 p-1"
      >
        {roles.map(({ id, label, Icon }) => {
          const active = role === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setRole(id)}
              className={`flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-[var(--k-primary)] text-white shadow"
                  : "text-[var(--k-ink)]/65 hover:text-[var(--k-ink)]"
              }`}
            >
              <Icon size={16} strokeWidth={2} />
              {label}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={googleLoading || loading}
        className="mt-5 flex w-full items-center justify-center gap-3 rounded-full bg-white px-4 py-3.5 text-sm font-medium text-[var(--k-ink)] shadow-sm transition hover:shadow disabled:opacity-60"
      >
        {googleLoading ? <Loader2 size={18} className="animate-spin" /> : <GoogleIcon />}
        Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3 text-xs text-[var(--k-ink)]/45">
        <span className="h-px flex-1 bg-[var(--k-ink)]/12" />
        OR
        <span className="h-px flex-1 bg-[var(--k-ink)]/12" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === "signup" && (
          <div className="relative">
            <User size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--k-ink)]/45" />
            <input
              aria-label="Full name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className={field}
            />
          </div>
        )}

        <div className="relative">
          <Mail size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--k-ink)]/45" />
          <input
            aria-label="Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className={field}
          />
        </div>

        <div className="relative">
          <LockKeyhole size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--k-ink)]/45" />
          <input
            aria-label="Password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete={mode === "signin" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className={`${field} pr-12`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--k-ink)]/50 hover:text-[var(--k-ink)]"
          >
            {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-[var(--k-warm)]/40 bg-[var(--k-sand)] px-4 py-2.5 text-xs text-[var(--k-ink)]"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading || googleLoading}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[var(--k-primary)] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--k-primary-hover)] disabled:opacity-60"
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          {mode === "signin" ? "Sign in" : "Create account"}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-[var(--k-ink)]/65">
        {mode === "signin" ? "Don't have an account? " : "Already have an account? "}
        <button
          type="button"
          onClick={() => {
            setError(null);
            setMode((m) => (m === "signin" ? "signup" : "signin"));
          }}
          className="font-semibold text-[var(--k-primary)] underline underline-offset-4"
        >
          {mode === "signin" ? "Sign up" : "Sign in"}
        </button>
      </p>
    </div>
  );
}