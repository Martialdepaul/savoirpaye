"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Mail, X } from "lucide-react";
import type { AdminOrder } from "@/lib/admin-data";
import { adminOrderAction } from "@/app/actions/admin";
import { useToast } from "@/components/ui/Toast";
import { fcfa } from "@/lib/dashboard-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { Badge, EmptyRow, ListToolbar, matches, shortDate, statusTone } from "./ui";

const STATUSES = ["Payé", "En attente", "Annulé"];

export default function OrdersList({ rows }: { rows: AdminOrder[] }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const act = async (r: AdminOrder, action: "pay" | "cancel" | "resend") => {
    const ask = {
      pay: `Valider ${r.ref} comme payée ? ${r.buyerName} recevra son accès par e-mail. À faire seulement si le paiement est prouvé.`,
      cancel: `Annuler ${r.ref} ? Le client n'aura pas accès au produit.`,
      resend: `Renvoyer l'e-mail de ${r.ref} à ${r.buyerEmail} ?`,
    }[action];
    if (!window.confirm(ask)) return;
    setBusy(r.id + action);
    const res = await adminOrderAction(r.id, action);
    setBusy(null);
    notify(res.ok ? { pay: "Commande validée", cancel: "Commande annulée", resend: "E-mail renvoyé" }[action] : res.error);
    if (res.ok) router.refresh();
  };
  const btn = "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn border border-line bg-white px-3 text-sm font-semibold hover:bg-page disabled:opacity-60";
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
              {r.status !== "Annulé" && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-line pt-3">
                  {r.status === "En attente" && (
                    <>
                      <button onClick={() => act(r, "pay")} disabled={!!busy} className={`${btn} text-primary`}>{busy === r.id + "pay" ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Valider le paiement</button>
                      <button onClick={() => act(r, "cancel")} disabled={!!busy} className={`${btn} text-danger`}>{busy === r.id + "cancel" ? <Loader2 size={15} className="animate-spin" /> : <X size={15} />} Annuler</button>
                    </>
                  )}
                  <button onClick={() => act(r, "resend")} disabled={!!busy} className={btn}>{busy === r.id + "resend" ? <Loader2 size={15} className="animate-spin" /> : <Mail size={15} />} Renvoyer l'e-mail</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="commandes" />
      {toast}
    </div>
  );
}
