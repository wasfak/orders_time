import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Company } from "@/models/Company";
import { sendTelegram, escapeHtml } from "@/lib/telegram";
import { cairoToday, getNextOrderDate, daysUntil, isoKey, formatDate } from "@/lib/order-date";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(req: NextRequest) {
  // Vercel automatically sends `Authorization: Bearer <CRON_SECRET>` when CRON_SECRET is set.
  const auth = req.headers.get("authorization");
  if (process.env.CRON_SECRET && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();
  const today = cairoToday();
  const companies = await Company.find();

  const due: { name: string; orderDay: number; next: Date; key: string; id: unknown }[] = [];

  for (const c of companies) {
    const next = getNextOrderDate(c.orderDay, today);
    const days = daysUntil(next, today);
    const key = isoKey(next);
    if (days === 1 && c.notifiedFor !== key) {
      due.push({ name: c.name, orderDay: c.orderDay, next, key, id: c._id });
    }
  }

  if (due.length > 0) {
    const lines = due.map(
      (d) => `• <b>${escapeHtml(d.name)}</b> — order day ${d.orderDay} (${formatDate(d.next)})`,
    );
    const text =
      `🛎️ <b>Order reminder</b>\n` +
      `The following ${due.length === 1 ? "order is" : "orders are"} due <b>tomorrow</b>:\n\n` +
      lines.join("\n");

    await sendTelegram(text);

    // Mark as notified so we don't send twice for the same date.
    await Promise.all(
      due.map((d) => Company.findByIdAndUpdate(d.id, { notifiedFor: d.key })),
    );
  }

  return NextResponse.json({ checkedAt: isoKey(today), notified: due.length });
}
