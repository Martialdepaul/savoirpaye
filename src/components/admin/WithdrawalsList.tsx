"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Loader2, X } from "lucide-react";
import type { AdminWithdrawal } from "@/lib/admin-data";
import { adminSetWithdrawalStatus } from "@/app/actions/admin";
import { fcfa } from "@/lib/dashboard-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";
import { Badge, EmptyRow, ListToolbar, matches, shortDate, statusTone } from "./ui";

const STATUSES = ["En attente", "Traité", "Refusé"];

export default function WithdrawalsList({ rows }: { rows: AdminWithdrawal[] }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("En attente");
  const [busy, setBusy] = useState<string | null>(null);

  const list = rows.filter((r) => (filter === "all" || r.status === filter) && matches(query, r.shopName, r.sellerName, r.sellerEmail, r.number, r.method));
  const pg = usePagination(list, 15, `${query}|${filter}`);

  const decide = async (r: AdminWithdrawal, status: "Traité" | "Refusé") => {
    const msg = status === "Traité"
      ? `Confirmer l'envoi de ${fcfa(r.amount - r.fee)} sur ${r.method} ${r.number} ? Le vendeur sera prévenu par e-mail.`
      : `Refuser ce retrait de ${fcfa(r.amount)} ? Le montant redevient disponible pour le vendeur.`;
    if (!window.confirm(msg)) return;
    setBusy(r.id);
    const res = await adminSetWithdrawalStatus(r.id, status);
    setBusy(null);
    notify(res.ok ? (status === "Traité" ? "Retrait marqué comme envoyé" : "Retrait refusé") : res.error);
    if (res.ok) router.refresh();
  };

  return (
    <div className="space-y-4">
      <ListToolbar
        query={query} onQuery={setQuery} placeholder="Boutique, vendeur ou numéro"
        filter={filter} onFilter={setFilter}
        filters={[...STATUSES.map((s) => ({ id: s, label: s, count: rows.filter((r) => r.status === s).length })), { id: "all", label: "Tous", count: rows.length }]}
      />
      <div ref={pg.anchorRef} />
      {pg.pageItems.length === 0 ? <EmptyRow text={filter === "En attente" ? "Aucun retrait à traiter. Tout est à jour." : "Aucun retrait ne correspond."} /> : (
        <ul className="space-y-3">
          {pg.pageItems.map((r) => (
            <li key={r.id} className="rounded-card border border-line bg-white p-4 shadow-soft">
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                    <span className="text-xs text-ink-2">Demandé le {shortDate(r.createdAt)}</span>
                  </div>
                  <span className="mt-1 block font-heading font-bold">{r.shopName}</span>
                  <span className="block break-all text-sm text-ink-2">{r.sellerName} · {r.sellerEmail}</span>
                </div>
                <div className="min-w-0 text-sm md:w-56">
                  <span className="block font-semibold">{r.method}</span>
                  <button type="button" onClick={() => navigator.clipboard.writeText(r.number).then(() => notify("Numéro copié"), () => {})}
                    className="num inline-flex min-h-9 items-center gap-1.5 text-ink-2 hover:text-primary" aria-label={`Copier le numéro ${r.number}`}>
                    {r.number} <Copy size={13} />
                  </button>
                </div>
                <div className="num text-sm md:w-40 md:text-right">
                  <span className="block whitespace-nowrap text-xs text-ink-2">À envoyer</span>
                  <span className="block whitespace-nowrap font-heading text-lg font-extrabold">{fcfa(r.amount - r.fee)}</span>
                  <span className="block whitespace-nowrap text-xs text-ink-2">{fcfa(r.amount)} − {fcfa(r.fee)} de frais</span>
                </div>
                {r.status === "En attente" && (
                  <div className="grid grid-cols-2 gap-2 md:flex md:w-auto md:flex-col">
                    <button onClick={() => decide(r, "Traité")} disabled={busy === r.id} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">
                      {busy === r.id ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Envoyé
                    </button>
                    <button onClick={() => decide(r, "Refusé")} disabled={busy === r.id} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn border border-line px-4 text-sm font-semibold text-danger hover:bg-[#FCEDED] disabled:opacity-60">
                      <X size={15} /> Refuser
                    </button>
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="retraits" />
      {toast}
    </div>
  );
}
