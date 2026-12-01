"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2 } from "lucide-react";
import type { AdminProduct } from "@/lib/admin-data";
import { adminSetProductStatus } from "@/app/actions/admin";
import { productUrl, type ProductType } from "@/lib/catalog";
import { fcfa } from "@/lib/dashboard-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";
import { Badge, EmptyRow, ListToolbar, matches, shortDate, statusTone } from "./ui";

const STATUSES = ["En ligne", "Brouillon", "Archivé"];

export default function ProductsList({ rows }: { rows: AdminProduct[] }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState<string | null>(null);

  const list = rows.filter((r) => (filter === "all" || r.status === filter) && matches(query, r.name, r.shopName, r.sellerEmail, r.type));
  const pg = usePagination(list, 15, `${query}|${filter}`);

  const setStatus = async (r: AdminProduct, status: "Archivé" | "Brouillon") => {
    if (status === "Archivé" && !window.confirm(`Retirer « ${r.name} » de la vente ? Les acheteurs gardent leur accès.`)) return;
    setBusy(r.id);
    const res = await adminSetProductStatus(r.id, status);
    setBusy(null);
    notify(res.ok ? (status === "Archivé" ? "Produit retiré de la vente" : "Produit remis en brouillon") : res.error);
    if (res.ok) router.refresh();
  };

  return (
    <div className="space-y-4">
      <ListToolbar
        query={query} onQuery={setQuery} placeholder="Produit, boutique ou e-mail du vendeur"
        filter={filter} onFilter={setFilter}
        filters={[{ id: "all", label: "Tous", count: rows.length }, ...STATUSES.map((s) => ({ id: s, label: s, count: rows.filter((r) => r.status === s).length }))]}
      />
      <div ref={pg.anchorRef} />
      {pg.pageItems.length === 0 ? <EmptyRow text="Aucun produit ne correspond." /> : (
        <ul className="space-y-3">
          {pg.pageItems.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-white p-4 shadow-soft">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    <span className="text-xs text-ink-2">{r.type}</span>
                  </div>
                  <Link href={productUrl({ slug: r.slug, type: r.type as ProductType })} target="_blank" className="mt-1 inline-flex items-start gap-1 break-words font-heading font-bold hover:text-primary">
                    {r.name} <ExternalLink size={13} className="mt-1 shrink-0" />
                  </Link>
                  <span className="block break-all text-sm text-ink-2">{r.shopName} · {r.sellerEmail}</span>
                  <span className="block text-xs text-ink-2">Créé le {shortDate(r.createdAt)}</span>
                </div>
                <div className="num text-sm md:w-36 md:text-right">
                  <span className="block whitespace-nowrap font-bold">{r.price ? fcfa(r.price) : "Gratuit"}</span>
                  <span className="text-ink-2">{r.sales} vente{r.sales > 1 ? "s" : ""}</span>
                </div>
                <div className="md:w-40 md:text-right">
                  {r.status === "Archivé" ? (
                    <button onClick={() => setStatus(r, "Brouillon")} disabled={busy === r.id} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-btn border border-line px-4 text-sm font-semibold hover:bg-page disabled:opacity-60 md:w-auto">
                      {busy === r.id && <Loader2 size={15} className="animate-spin" />} Rétablir
                    </button>
                  ) : (
                    <button onClick={() => setStatus(r, "Archivé")} disabled={busy === r.id} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-btn border border-danger px-4 text-sm font-semibold text-danger hover:bg-[#FCEDED] disabled:opacity-60 md:w-auto">
                      {busy === r.id && <Loader2 size={15} className="animate-spin" />} Retirer de la vente
                    </button>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="produits" />
      {toast}
    </div>
  );
}
