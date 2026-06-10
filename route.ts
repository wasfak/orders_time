import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Company } from "@/models/Company";

export const dynamic = "force-dynamic";

interface SerializedCompany {
  id: string;
  name: string;
  orderDay: number;
  notes: string;
  createdAt: string | null;
}

function serialize(doc: {
  _id: unknown;
  name: string;
  orderDay: number;
  notes?: string;
  createdAt?: Date;
}): SerializedCompany {
  return {
    id: String(doc._id),
    name: doc.name,
    orderDay: doc.orderDay,
    notes: doc.notes ?? "",
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : null,
  };
}

export async function GET() {
  await connectDB();
  const companies = await Company.find().sort({ name: 1 }).lean();
  return NextResponse.json(companies.map((c) => serialize(c)));
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { name?: string; orderDay?: number; notes?: string };

  const name = String(body.name ?? "").trim();
  const orderDay = Number(body.orderDay);
  const notes = String(body.notes ?? "").trim();

  if (!name) {
    return NextResponse.json({ error: "Company name is required" }, { status: 400 });
  }
  if (!Number.isInteger(orderDay) || orderDay < 1 || orderDay > 31) {
    return NextResponse.json({ error: "Order day must be a number between 1 and 31" }, { status: 400 });
  }

  await connectDB();
  const created = await Company.create({ name, orderDay, notes });
  return NextResponse.json(serialize(created.toObject()), { status: 201 });
}
