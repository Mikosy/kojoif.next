"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Download, Loader2, Send, Smartphone } from "lucide-react";
import { markRead } from "@/app/notifications/actions";
import { removePushSubscription, savePushSubscription, sendTestNotification } from "@/app/notifications/push-actions";

export function MarkRead({ id }: { id: string }) {
  const router = useRouter();
  useEffect(() => {
    markRead(id).then(() => router.refresh());
  }, [id, router]);
  return null;
}

type State = "checking" | "no-key" | "unsupported" | "install-ios" | "blocked" | "off" | "on";
type InstallPrompt = Event & { prompt: () => Promise<void> };

function toKey(base64: string) {
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

export function EnablePush({
  publicKey,
  audience,
  cardClass,
}: {
  publicKey: string;
  audience: "landlord" | "tenant";
  cardClass: string;
}) {
  const [state, setState] = useState<State>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [installEvent, setInstallEvent] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const onInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPrompt);
    };
    window.addEventListener("beforeinstallprompt", onInstall);

    (async () => {
      if (!publicKey) return setState("no-key");
      const ios =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true;

      if (ios && !standalone) return setState("install-ios");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return setState("unsupported");
      }
      if (Notification.permission === "denied") return setState("blocked");

      const registration = await navigator.serviceWorker.getRegistration();
      const existing = await registration?.pushManager.getSubscription();
      setState(existing && Notification.permission === "granted" ? "on" : "off");
    })();

    return () => window.removeEventListener("beforeinstallprompt", onInstall);
  }, [publicKey]);

  async function enable() {
    setBusy(true);
    setMessage(null);
    try {
      const registration =
        (await navigator.serviceWorker.getRegistration()) ?? (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }

      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey) }));
      const json = subscription.toJSON();
      const saved = await savePushSubscription(
        { endpoint: subscription.endpoint, keys: { p256dh: json.keys?.p256dh ?? "", auth: json.keys?.auth ?? "" } },
        navigator.userAgent,
      );
      if (saved.error) throw new Error(saved.error);
      setState("on");
    } catch {
      setMessage("Could not turn on notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage(null);
    try {
      const registration = await navigator.serviceWorker.getRegistration();
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await removePushSubscription(subscription.endpoint);
        await subscription.unsubscribe();
      }
      setState("off");
    } catch {
      setMessage("Could not turn off notifications. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function test() {
    setBusy(true);
    await sendTestNotification(audience);
    setBusy(false);
    setMessage("Sent. It should pop up in a moment.");
  }

  const button = "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition disabled:opacity-60";
  const solid = `${button} bg-[var(--k-primary)] text-[var(--k-on-primary)] hover:bg-[var(--k-primary-hover)]`;
  const outline = `${button} border border-[var(--k-ink)]/20 hover:bg-[var(--k-brand-soft)]`;

  let text: React.ReactNode = null;
  let actions: React.ReactNode = null;
  if (state === "checking") return null;
  if (state === "no-key") text = "Push notifications are not set up on this server yet.";
  else if (state === "unsupported") text = "This browser does not support push notifications. In-app notifications still work.";
  else if (state === "install-ios") {
    text = (
      <>
        <span className="font-semibold">Get notifications on your iPhone or iPad.</span> Tap the Share button, choose{" "}
        <em>Add to Home Screen</em>, then open kojoif from its icon and return to this page to turn notifications on.
      </>
    );
  } else if (state === "blocked") {
    text = "Notifications are blocked for this site. Allow them in your browser's site settings, then reload this page.";
  } else if (state === "off") {
    text = "Get a pop-up on this device when something happens, even when kojoif is closed.";
    actions = (
      <button type="button" onClick={enable} disabled={busy} className={solid}>
        {busy ? <Loader2 size={15} className="animate-spin" /> : <Bell size={15} />}
        Turn on notifications
      </button>
    );
  } else {
    text = "Notifications are on for this device.";
    actions = (
      <>
        <button type="button" onClick={test} disabled={busy} className={solid}>
          <Send size={15} />
          Send a test notification
        </button>
        <button type="button" onClick={disable} disabled={busy} className={outline}>
          <BellOff size={15} />
          Turn off
        </button>
      </>
    );
  }

  return (
    <div className={`${cardClass} mb-4 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5`}>
      <div className="flex min-w-0 flex-1 items-start gap-3 text-sm">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--k-brand-soft)] text-[var(--k-primary)]">
          <Smartphone size={17} />
        </span>
        <div className="min-w-0 pt-1.5">
          <p>{text}</p>
          {message && <p className="mt-1 text-xs text-[var(--k-ink)]/60">{message}</p>}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {actions}
        {installEvent && (
          <button
            type="button"
            onClick={() => installEvent.prompt()}
            className={outline}
          >
            <Download size={15} />
            Install app
          </button>
        )}
      </div>
    </div>
  );
}