"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2 } from "lucide-react";
import type { AdminSeller } from "@/lib/admin-data";
import { adminSetPlan } from "@/app/actions/admin";
import { fcfa } from "@/lib/dashboard-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";
import { Badge, EmptyRow, ListToolbar, matches, shortDate } from "./ui";

const PLANS = ["Starter", "Pro", "Business"];
const isPaidPlan = (p: string | null) => p === "Pro" || p === "Business";

export default function SellersList({ rows }: { rows: AdminSeller[] }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);

  const byFilter = (r: AdminSeller) =>
    filter === "all" ? true : filter === "none" ? !r.shopId : filter === "paid" ? isPaidPlan(r.plan) : r.plan === filter;
  const list = rows.filter((r) => byFilter(r) && matches(query, r.name, r.email, r.phone, r.shopName));
  const pg = usePagination(list, 15, `${query}|${filter}`);

  const changePlan = async (shopId: string, plan: string) => {
    setBusy(shopId);
    const res = await adminSetPlan(shopId, plan);
    setBusy(null);
    notify(res.ok ? `Offre changée : ${plan}` : res.error);
    if (res.ok) router.refresh();
  };

  return (
    <div className="space-y-4">
      <ListToolbar
        query={query} onQuery={setQuery} placeholder="Nom, e-mail, téléphone ou boutique"
        filter={filter} onFilter={setFilter}
        filters={[
          { id: "all", label: "Tous", count: rows.length },
          { id: "paid", label: "Abonnés", count: rows.filter((r) => isPaidPlan(r.plan)).length },
          { id: "Starter", label: "Starter", count: rows.filter((r) => r.plan === "Starter").length },
          { id: "none", label: "Sans boutique", count: rows.filter((r) => !r.shopId).length },
        ]}
      />
      <div ref={pg.anchorRef} />
      {pg.pageItems.length === 0 ? <EmptyRow text="Aucun utilisateur ne correspond." /> : (
        <ul className="space-y-3">
          {pg.pageItems.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-white p-4 shadow-soft">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-bold">{r.name}</span>
                    {!r.verified && <Badge tone="gold">E-mail non vérifié</Badge>}
                  </div>
                  <a href={`mailto:${r.email}`} className="block break-all text-sm text-ink-2 hover:text-primary">{r.email}</a>
                  {r.phone && <span className="block text-sm text-ink-2">{r.phone}</span>}
                  <span className="mt-1 block text-xs text-ink-2">Inscrit le {shortDate(r.createdAt)}</span>
                </div>
                <div className="min-w-0 md:w-56">
                  {r.shopId ? (
                    <>
                      <Link href={`/boutique/${r.shopSlug}`} target="_blank" className="inline-flex items-center gap-1 break-all text-sm font-semibold hover:text-primary">{r.shopName} <ExternalLink size={13} /></Link>
                      <span className="num block text-xs text-ink-2">{r.products} produit{r.products > 1 ? "s" : ""} · <span className="whitespace-nowrap">{fcfa(r.sales)}</span> de ventes</span>
                    </>
                  ) : <span className="text-sm text-ink-2">Pas encore de boutique</span>}
                </div>
                {r.shopId && (
                  <label className="flex items-center gap-2 md:w-48">
                    <span className="text-sm text-ink-2">Offre</span>
                    <select value={r.plan ?? "Starter"} disabled={busy === r.shopId} onChange={(e) => changePlan(r.shopId!, e.target.value)}
                      className="min-h-11 flex-1 rounded-btn border border-line bg-white px-3 text-sm font-semibold focus:border-primary focus:outline-none">
                      {PLANS.map((p) => <option key={p}>{p}</option>)}
                    </select>
                    {busy === r.shopId && <Loader2 size={16} className="animate-spin text-primary" />}
                  </label>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="utilisateurs" />
      {toast}
    </div>
  );
}
