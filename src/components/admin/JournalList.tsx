"use client";

import { useState } from "react";
import type { AdminLogRow } from "@/lib/admin-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { EmptyRow, ListToolbar, matches } from "./ui";

const when = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function JournalList({ rows }: { rows: AdminLogRow[] }) {
  const [query, setQuery] = useState("");
  const list = rows.filter((r) => matches(query, r.action, r.target, r.adminEmail));
  const pg = usePagination(list, 25, query);
  return (
    <div className="space-y-4">
      <ListToolbar query={query} onQuery={setQuery} placeholder="Action, boutique, produit ou administrateur" />
      <div ref={pg.anchorRef} />
      {pg.pageItems.length === 0 ? <EmptyRow text={rows.length ? "Aucune action ne correspond." : "Aucune action pour l'instant."} /> : (
        <ul className="divide-y divide-line rounded-card border border-line bg-white shadow-soft">
          {pg.pageItems.map((r) => (
            <li key={r.id} className="flex flex-col gap-1 p-4 sm:flex-row sm:items-center sm:gap-4">
              <div className="min-w-0 flex-1">
                <span className="block font-semibold">{r.action}</span>
                <span className="block break-words text-sm text-ink-2">{r.target}</span>
              </div>
              <div className="text-xs text-ink-2 sm:text-right">
                <span className="block break-all">{r.adminEmail}</span>
                <span className="num block">{when(r.createdAt)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="actions" />
    </div>
  );
}
