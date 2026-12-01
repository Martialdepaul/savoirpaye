"use client";

import { useState } from "react";
import type { AdminOrder } from "@/lib/admin-data";
import { fcfa } from "@/lib/dashboard-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { Badge, EmptyRow, ListToolbar, matches, shortDate, statusTone } from "./ui";

const STATUSES = ["Payé", "En attente", "Annulé"];

export default function OrdersList({ rows }: { rows: AdminOrder[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const list = rows.filter((r) => (filter === "all" || r.status === filter) && matches(query, r.ref, r.product, r.shopName, r.buyerName, r.buyerEmail, r.buyerPhone));
  const pg = usePagination(list, 20, `${query}|${filter}`);

  return (
    <div className="space-y-4">
      <ListToolbar
        query={query} onQuery={setQuery} placeholder="Référence, produit, boutique ou client"
        filter={filter} onFilter={setFilter}
        filters={[{ id: "all", label: "Toutes", count: rows.length }, ...STATUSES.map((s) => ({ id: s, label: s, count: rows.filter((r) => r.status === s).length }))]}
      />
      <div ref={pg.anchorRef} />
      {pg.pageItems.length === 0 ? <EmptyRow text="Aucune commande ne correspond." /> : (
        <ul className="space-y-3">
          {pg.pageItems.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-white p-4 shadow-soft">
              <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="num font-heading font-bold">{r.ref}</span>
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    <Badge tone={r.offPlatform ? "grey" : "ai"}>{r.offPlatform ? "Payé au vendeur" : "Via Savoirpay"}</Badge>
                  </div>
                  <span className="mt-1 block break-words text-sm font-semibold">{r.product}</span>
                  <span className="block text-sm text-ink-2">Boutique : {r.shopName}</span>
                </div>
                <div className="min-w-0 text-sm md:w-60">
                  <span className="block font-semibold">{r.buyerName}</span>
                  <span className="block break-all text-ink-2">{r.buyerEmail}</span>
                  <span className="block text-ink-2">{r.buyerPhone} · {r.method}</span>
                </div>
                <div className="num text-sm md:w-36 md:text-right">
                  <span className="block whitespace-nowrap font-bold">{fcfa(r.amount)}</span>
                  {r.commission > 0 && <span className="block whitespace-nowrap text-xs text-ink-2">Commission {fcfa(r.commission)}</span>}
                  <span className="block text-xs text-ink-2">{shortDate(r.createdAt)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="commandes" />
    </div>
  );
}
