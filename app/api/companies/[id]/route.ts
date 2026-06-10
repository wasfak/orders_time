import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Company } from "@/models/Company";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await req.json()) as { name?: string; orderDay?: number; notes?: string };

  const update: { name?: string; orderDay?: number; notes?: string; notifiedFor?: string } = {};

  if (body.name !== undefined) {
    const name = String(body.name).trim();
    if (!name) return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 });
    update.name = name;
  }
  if (body.orderDay !== undefined) {
    const orderDay = Number(body.orderDay);
    if (!Number.isInteger(orderDay) || orderDay < 1 || orderDay > 31) {
      return NextResponse.json({ error: "Order day must be between 1 and 31" }, { status: 400 });
    }
    update.orderDay = orderDay;
    update.notifiedFor = ""; // reset so the new date can notify
  }
  if (body.notes !== undefined) {
    update.notes = String(body.notes).trim();
  }

  await connectDB();
  const updated = await Company.findByIdAndUpdate(id, update, { new: true }).lean();
  if (!updated) return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await connectDB();
  await Company.findByIdAndDelete(id);
  return NextResponse.json({ ok: true });
}
