// All date math is anchored to Africa/Cairo so "tomorrow" is correct
// regardless of where the server (Vercel = UTC) runs.

export function cairoToday(now: Date = new Date()): Date {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Cairo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const [y, m, d] = fmt.format(now).split("-").map(Number);
  return new Date(y, m - 1, d); // local-midnight date carrying the Cairo calendar day
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/** Next occurrence of `orderDay` (1–31), clamped to the month length. */
export function getNextOrderDate(orderDay: number, today: Date = cairoToday()): Date {
  const y = today.getFullYear();
  const m = today.getMonth();
  const thisClamp = Math.min(orderDay, daysInMonth(y, m));
  let target = new Date(y, m, thisClamp);

  if (target < today) {
    const nm = m + 1;
    const ny = y + Math.floor(nm / 12);
    const nmi = nm % 12;
    target = new Date(ny, nmi, Math.min(orderDay, daysInMonth(ny, nmi)));
  }
  return target;
}

export function daysUntil(target: Date, today: Date = cairoToday()): number {
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

export type OrderStatus = "today" | "tomorrow" | "soon" | "upcoming";

export interface OrderInfo {
  next: Date;
  days: number;
  status: OrderStatus;
}

export function getOrderInfo(orderDay: number, today: Date = cairoToday()): OrderInfo {
  const next = getNextOrderDate(orderDay, today);
  const days = daysUntil(next, today);

  let status: OrderStatus;
  if (days <= 0) status = "today";
  else if (days === 1) status = "tomorrow";
  else if (days <= 3) status = "soon"; // <- color changes here (within 3 days)
  else status = "upcoming";

  return { next, days, status };
}

export function isoKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
