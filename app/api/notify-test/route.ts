import { sendPush } from "@/lib/push";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const sent = await sendPush({
      title: "Order Tracker",
      body: "✅ Test alert — notifications are working!",
      url: "/",
    });
    return NextResponse.json({ ok: true, sent });
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 500 },
    );
  }
}
