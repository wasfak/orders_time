"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type State = "idle" | "on" | "loading" | "unsupported";

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}

export function EnableNotifications() {
  const [state, setState] = useState<State>("idle");

  // On load, detect support and whether we're already subscribed.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported");
      return;
    }
    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then(async (reg) => {
        if (!reg) {
          setState("idle");
          return;
        }
        const sub = await reg.pushManager.getSubscription();
        setState(sub ? "on" : "idle");
      })
      .catch(() => setState("idle"));
  }, []);

  async function enable() {
    setState("loading");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        toast.error("Notification permission was denied");
        setState("idle");
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!key) throw new Error("Missing NEXT_PUBLIC_VAPID_PUBLIC_KEY");

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub),
      });
      if (!res.ok) throw new Error("Failed to save subscription");

      setState("on");
      toast.success("Desktop notifications enabled");
    } catch (err) {
      toast.error((err as Error).message);
      setState("idle");
    }
  }

  if (state === "unsupported") return null;

  return (
    <Button
      variant="outline"
      onClick={() => void enable()}
      disabled={state === "loading" || state === "on"}
    >
      {state === "loading" ? (
        <Loader2 className="mr-1 h-4 w-4 animate-spin" />
      ) : state === "on" ? (
        <Bell className="mr-1 h-4 w-4" />
      ) : (
        <BellOff className="mr-1 h-4 w-4" />
      )}
      {state === "on" ? "Notifications on" : "Enable notifications"}
    </Button>
  );
}
