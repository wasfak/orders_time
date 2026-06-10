"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Bell, Trash2, Loader2, Building2, RefreshCw } from "lucide-react";
import { toast, Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AddCompanyDialog } from "@/components/add-company-dialog";
import { getOrderInfo, formatDate, type OrderStatus } from "@/lib/order-date";
import { EnableNotifications } from "./enable-notifications";

interface Company {
  id: string;
  name: string;
  orderDay: number;
  notes: string;
}

const STATUS_STYLE: Record<
  OrderStatus,
  { row: string; badge: string; label: (days: number) => string }
> = {
  today: {
    row: "bg-red-500/10",
    badge:
      "bg-red-500/15 text-red-600 dark:text-red-400 ring-1 ring-red-500/30",
    label: () => "Order today",
  },
  tomorrow: {
    row: "bg-red-500/10",
    badge:
      "bg-red-500/15 text-red-600 dark:text-red-400 ring-1 ring-red-500/30",
    label: () => "Tomorrow",
  },
  soon: {
    row: "bg-amber-500/10",
    badge:
      "bg-amber-500/15 text-amber-600 dark:text-amber-400 ring-1 ring-amber-500/30",
    label: (d) => `In ${d} days`,
  },
  upcoming: {
    row: "",
    badge: "bg-muted text-muted-foreground ring-1 ring-border",
    label: (d) => `In ${d} days`,
  },
};

export function Dashboard() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/companies", { cache: "no-store" });
      const data = (await res.json()) as Company[];
      setCompanies(data);
    } catch {
      toast.error("Failed to load companies");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Compute status for each company and sort soonest-first.
  const rows = useMemo(() => {
    return companies
      .map((c) => ({ ...c, info: getOrderInfo(c.orderDay) }))
      .sort((a, b) => a.info.days - b.info.days);
  }, [companies]);

  async function handleDelete(c: Company) {
    if (!confirm(`Delete "${c.name}"?`)) return;
    try {
      const res = await fetch(`/api/companies/${c.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setCompanies((prev) => prev.filter((x) => x.id !== c.id));
      toast.success(`${c.name} deleted`);
    } catch {
      toast.error("Failed to delete");
    }
  }

  async function handleTest() {
    setTesting(true);
    try {
      const res = await fetch("/api/notify-test", { method: "POST" });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error ?? "Failed to send");
      toast.success("Test alert sent — check Telegram");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setTesting(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10">
      <Toaster richColors position="top-center" />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Building2 className="h-6 w-6" />
            Order Tracker
          </h1>
          <p className="text-sm text-muted-foreground">
            Rows turn amber 3 days before, red the day before. A Telegram alert
            is sent 1 day before.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            title="Refresh"
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => void handleTest()}
            disabled={testing}
          >
            {testing ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Bell className="mr-1 h-4 w-4" />
            )}
            Test alert
          </Button>
          <AddCompanyDialog onAdded={() => void load()} />
          <EnableNotifications />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Companies</CardTitle>
          <CardDescription>
            {loading ? "Loading…" : `${companies.length} tracked`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-10 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No companies yet. Click “Add company” to start.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Company</TableHead>
                  <TableHead className="w-24 text-center">Order day</TableHead>
                  <TableHead>Next order</TableHead>
                  <TableHead className="w-32">Status</TableHead>
                  <TableHead className="w-12" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((c) => {
                  const style = STATUS_STYLE[c.info.status];
                  return (
                    <TableRow key={c.id} className={style.row}>
                      <TableCell className="font-medium">
                        {c.name}
                        {c.notes && (
                          <span className="block text-xs font-normal text-muted-foreground">
                            {c.notes}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center tabular-nums">
                        {c.orderDay}
                      </TableCell>
                      <TableCell className="text-sm">
                        {formatDate(c.info.next)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
                        >
                          {style.label(c.info.days)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleDelete(c)}
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
