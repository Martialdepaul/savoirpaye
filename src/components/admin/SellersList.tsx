"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Ban, ExternalLink, Loader2, RotateCcw, Trash2 } from "lucide-react";
import type { AdminSeller } from "@/lib/admin-data";
import { adminDeleteUser, adminSetBanned, adminSetPlan } from "@/app/actions/admin";
import { fcfa } from "@/lib/dashboard-data";
import Pagination, { usePagination } from "@/components/ui/Pagination";
import { useToast } from "@/components/ui/Toast";
import { Badge, EmptyRow, ListToolbar, matches, shortDate } from "./ui";

const PLANS = ["Starter", "Pro", "Business"];
const DURATIONS = [{ m: 1, label: "1 mois" }, { m: 3, label: "3 mois" }, { m: 6, label: "6 mois" }, { m: 12, label: "12 mois" }, { m: 0, label: "Sans échéance" }];
const isPaidPlan = (p: string | null) => p === "Pro" || p === "Business";
const soon = (iso: string | null) => !!iso && new Date(iso).getTime() - Date.now() < 7 * 86_400_000;

function PlanEditor({ r, onDone }: { r: AdminSeller; onDone: (msg: string, ok: boolean) => void }) {
  const [plan, setPlan] = useState(isPaidPlan(r.plan) ? r.plan! : "Pro");
  const [months, setMonths] = useState(1);
  const [busy, setBusy] = useState(false);
  const save = async (p: string, m: number) => {
    setBusy(true);
    const res = await adminSetPlan(r.shopId!, p, m);
    setBusy(false);
    onDone(res.ok ? (p === "Starter" ? "Repassé en Starter" : `Offre ${p} activée`) : res.error, res.ok);
  };
  const select = "min-h-11 w-full rounded-btn border border-line bg-white px-3 text-sm font-semibold focus:border-primary focus:outline-none";
  return (
    <div className="mt-3 grid grid-cols-1 gap-2 rounded-btn bg-page p-3 sm:grid-cols-[1fr_1fr_auto]">
      <label className="block text-xs font-semibold text-ink-2">Offre
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className={`${select} mt-1`}>
          {PLANS.filter((p) => p !== "Starter").map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="block text-xs font-semibold text-ink-2">Durée payée
        <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className={`${select} mt-1`}>
          {DURATIONS.map((d) => <option key={d.m} value={d.m}>{d.label}</option>)}
        </select>
      </label>
      <div className="flex items-end gap-2">
        <button onClick={() => save(plan, months)} disabled={busy} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-btn bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:opacity-60">
          {busy && <Loader2 size={15} className="animate-spin" />} Activer
        </button>
        {isPaidPlan(r.plan) && (
          <button onClick={() => save("Starter", 0)} disabled={busy} className="min-h-11 rounded-btn border border-line bg-white px-3 text-sm font-semibold hover:bg-page disabled:opacity-60">Starter</button>
        )}
      </div>
      {r.plan === plan && r.planUntil && months > 0 && (
        <p className="text-xs text-ink-2 sm:col-span-3">Renouvellement : la durée s'ajoute à l'échéance actuelle ({shortDate(r.planUntil)}).</p>
      )}
    </div>
  );
}

export default function SellersList({ rows }: { rows: AdminSeller[] }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const byFilter = (r: AdminSeller) =>
    filter === "all" ? true
      : filter === "none" ? !r.shopId
      : filter === "paid" ? isPaidPlan(r.plan)
      : filter === "expiring" ? isPaidPlan(r.plan) && soon(r.planUntil)
      : filter === "banned" ? r.banned
      : r.plan === filter;
  const list = rows.filter((r) => byFilter(r) && matches(query, r.name, r.email, r.phone, r.shopName));
  const pg = usePagination(list, 15, `${query}|${filter}`);

  const finish = (msg: string, ok: boolean) => {
    notify(msg);
    if (ok) { setEditing(null); router.refresh(); }
  };

  const toggleBan = async (r: AdminSeller) => {
    let reason = "";
    if (!r.banned) {
      const answer = window.prompt(`Suspendre ${r.name} ? Il ne pourra plus se connecter et ses produits seront retirés de la vente.\n\nMotif (facultatif) :`);
      if (answer === null) return;
      reason = answer;
    } else if (!window.confirm(`Rétablir le compte de ${r.name} ? Il pourra se reconnecter (ses produits restent en brouillon).`)) return;
    setBusy(r.id);
    const res = await adminSetBanned(r.id, !r.banned, reason);
    setBusy(null);
    finish(res.ok ? (r.banned ? "Compte rétabli" : "Compte suspendu") : res.error, res.ok);
  };

  const remove = async (r: AdminSeller) => {
    const typed = window.prompt(
      `Supprimer le compte de ${r.name} (${r.email}) ?\n\n` +
      "• Sans aucune commande : tout est effacé définitivement.\n" +
      "• Avec des commandes : le compte est anonymisé et fermé, ses produits sont archivés, et les acheteurs gardent leur accès.\n\n" +
      "Tapez SUPPRIMER pour confirmer :",
    );
    if (typed === null) return;
    if (typed.trim().toUpperCase() !== "SUPPRIMER") return notify("Suppression annulée : tapez SUPPRIMER pour confirmer.");
    setBusy(r.id);
    const res = await adminDeleteUser(r.id);
    setBusy(null);
    finish(res.ok ? (res.anonymized ? "Compte anonymisé et fermé (ventes conservées)" : "Compte supprimé") : res.error, res.ok);
  };

  return (
    <div className="space-y-4">
      <ListToolbar
        query={query} onQuery={setQuery} placeholder="Nom, e-mail, téléphone ou boutique"
        filter={filter} onFilter={setFilter}
        filters={[
          { id: "all", label: "Tous", count: rows.length },
          { id: "paid", label: "Abonnés", count: rows.filter((r) => isPaidPlan(r.plan)).length },
          { id: "expiring", label: "Expirent sous 7 j", count: rows.filter((r) => isPaidPlan(r.plan) && soon(r.planUntil)).length },
          { id: "Starter", label: "Starter", count: rows.filter((r) => r.plan === "Starter").length },
          { id: "none", label: "Sans boutique", count: rows.filter((r) => !r.shopId).length },
          { id: "banned", label: "Suspendus", count: rows.filter((r) => r.banned).length },
        ]}
      />
      <div ref={pg.anchorRef} />
      {pg.pageItems.length === 0 ? <EmptyRow text="Aucun utilisateur ne correspond." /> : (
        <ul className="space-y-3">
          {pg.pageItems.map((r) => (
            <li key={r.id} className={`rounded-card border bg-white p-4 shadow-soft ${r.banned ? "border-danger/40" : "border-line"}`}>
              <div className="flex flex-col gap-3 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-heading font-bold">{r.name}</span>
                    {r.banned && <Badge tone="red">Suspendu</Badge>}
                    {!r.verified && <Badge tone="gold">E-mail non vérifié</Badge>}
                  </div>
                  <a href={`mailto:${r.email}`} className="block break-all text-sm text-ink-2 hover:text-primary">{r.email}</a>
                  {r.phone && <span className="block text-sm text-ink-2">{r.phone}</span>}
                  <span className="mt-1 block text-xs text-ink-2">Inscrit le {shortDate(r.createdAt)}</span>
                  {r.banned && r.banReason && <span className="block text-xs text-danger">Motif : {r.banReason}</span>}
                </div>
                <div className="min-w-0 md:w-56">
                  {r.shopId ? (
                    <>
                      <Link href={`/boutique/${r.shopSlug}`} target="_blank" className="inline-flex items-center gap-1 break-all text-sm font-semibold hover:text-primary">{r.shopName} <ExternalLink size={13} /></Link>
                      <span className="num block text-xs text-ink-2">{r.products} produit{r.products > 1 ? "s" : ""} · <span className="whitespace-nowrap">{fcfa(r.sales)}</span> de ventes</span>
                    </>
                  ) : <span className="text-sm text-ink-2">Pas encore de boutique</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2 md:w-64 md:justify-end">
                  {r.shopId && (
                    <button onClick={() => setEditing(editing === r.id ? null : r.id)} className="flex min-h-11 items-center gap-2 rounded-btn border border-line px-3 text-left text-sm hover:bg-page">
                      <Badge tone={isPaidPlan(r.plan) ? (soon(r.planUntil) ? "gold" : "green") : "grey"}>{r.plan}</Badge>
                      <span className="text-xs text-ink-2">
                        {r.planUntil ? `jusqu'au ${shortDate(r.planUntil)}` : r.expiredPlan ? `${r.expiredPlan} expiré` : isPaidPlan(r.plan) ? "sans échéance" : "Changer"}
                      </span>
                    </button>
                  )}
                  <button onClick={() => remove(r)} disabled={busy === r.id} aria-label={`Supprimer le compte de ${r.name}`}
                    className="flex size-11 items-center justify-center rounded-btn border border-line text-danger hover:bg-[#FCEDED] disabled:opacity-60">
                    <Trash2 size={16} />
                  </button>
                  <button onClick={() => toggleBan(r)} disabled={busy === r.id} aria-label={r.banned ? `Rétablir ${r.name}` : `Suspendre ${r.name}`}
                    className={`flex size-11 items-center justify-center rounded-btn border disabled:opacity-60 ${r.banned ? "border-line text-primary hover:bg-mint" : "border-line text-danger hover:bg-[#FCEDED]"}`}>
                    {busy === r.id ? <Loader2 size={16} className="animate-spin" /> : r.banned ? <RotateCcw size={16} /> : <Ban size={16} />}
                  </button>
                </div>
              </div>
              {editing === r.id && r.shopId && <PlanEditor r={r} onDone={finish} />}
            </li>
          ))}
        </ul>
      )}
      <Pagination page={pg.page} pageCount={pg.pageCount} total={pg.total} from={pg.from} to={pg.to} onChange={pg.setPage} label="utilisateurs" />
      {toast}
    </div>
  );
}
