import * as webpush from "web-push";
import { connectDB } from "@/lib/db";
import { PushSub } from "@/models/PushSubscription";

let configured = false;

function configure() {
  if (configured) return;
  const subject = process.env.VAPID_SUBJECT;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;

  if (!subject || !publicKey || !privateKey) {
    throw new Error(
      "Missing VAPID env vars (VAPID_SUBJECT, NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY)",
    );
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
}

interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

/** Sends a push to every stored subscription. Returns how many were delivered. */
export async function sendPush(payload: PushPayload): Promise<number> {
  configure();
  await connectDB();

  const subs = await PushSub.find();
  const data = JSON.stringify(payload);
  let sent = 0;

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: s.endpoint,
            keys: { p256dh: s.keys.p256dh, auth: s.keys.auth },
          },
          data,
        );
        sent += 1;
      } catch (err) {
        const code = (err as { statusCode?: number }).statusCode;
        // 404/410 = subscription expired or unsubscribed → clean it up.
        if (code === 404 || code === 410) {
          await PushSub.deleteOne({ _id: s._id });
        }
      }
    }),
  );

  return sent;
}
