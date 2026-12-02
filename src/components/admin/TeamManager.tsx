"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Crown, Loader2, Trash2, UserPlus } from "lucide-react";
import type { TeamMember } from "@/lib/admin-data";
import { adminAddMember, adminRemoveMember } from "@/app/actions/admin";
import { useToast } from "@/components/ui/Toast";
import { Badge, shortDate } from "./ui";

export default function TeamManager({ team, me }: { team: TeamMember[]; me: string }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("add");
    setError("");
    const res = await adminAddMember(email);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    setEmail("");
    notify("Admin ajouté : il a reçu un e-mail");
    router.refresh();
  };

  const remove = async (m: TeamMember) => {
    if (!window.confirm(`Retirer ${m.name ?? m.email} de l'équipe ? Il perd l'accès à l'administration immédiatement (son compte reste actif).`)) return;
    setBusy(m.email);
    const res = await adminRemoveMember(m.email);
    setBusy(null);
    notify(res.ok ? "Admin retiré de l'équipe" : res.error);
    if (res.ok) router.refresh();
  };

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-6">
        <h2 className="font-heading text-lg font-bold">Nommer un admin</h2>
        <p className="mt-1 text-sm text-ink-2">
          Saisissez l'adresse e-mail de la personne. Si elle n'a pas encore de compte, elle devra en créer un avec cette même adresse.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Adresse e-mail</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="prenom@exemple.com" autoComplete="off"
              className="w-full rounded-btn border border-line bg-white px-4 py-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 sm:text-sm" />
          </label>
          <button type="submit" disabled={busy === "add"} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-primary px-5 font-bold text-white hover:bg-primary-hover disabled:opacity-60">
            {busy === "add" ? <Loader2 size={17} className="animate-spin" /> : <UserPlus size={17} />} Ajouter
          </button>
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      </form>

      <section className="rounded-card border border-line bg-white shadow-soft">
        <h2 className="border-b border-line px-4 py-3 font-heading text-lg font-bold sm:px-6">Équipe ({team.length})</h2>
        <ul className="divide-y divide-line">
          {team.map((m) => (
            <li key={m.email} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:px-6">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{m.name ?? "Pas encore de compte"}</span>
                  {m.role === "principal"
                    ? <Badge tone="gold"><Crown size={12} className="mr-1" /> Admin principal</Badge>
                    : <Badge tone="green">Admin</Badge>}
                  {m.email === me.toLowerCase() && <Badge>Vous</Badge>}
                </div>
                <span className="block break-all text-sm text-ink-2">{m.email}</span>
                {m.addedBy && m.createdAt && <span className="block text-xs text-ink-2">Ajouté par {m.addedBy} le {shortDate(m.createdAt)}</span>}
              </div>
              {m.role === "admin" ? (
                <button onClick={() => remove(m)} disabled={busy === m.email} className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn border border-line px-4 text-sm font-semibold text-danger hover:bg-[#FCEDED] disabled:opacity-60">
                  {busy === m.email ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Retirer
                </button>
              ) : (
                <span className="text-xs text-ink-2 sm:max-w-48 sm:text-right">Défini dans Vercel (ADMIN_EMAILS)</span>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-line bg-page p-4 text-sm text-ink-2 sm:p-6">
        <h2 className="font-heading text-base font-bold text-ink">Qui peut faire quoi</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li><strong className="text-ink">Admin principal</strong> : tout, y compris nommer ou retirer des admins et modifier les Réglages (prix, commissions, quotas).</li>
          <li><strong className="text-ink">Admin</strong> : vendeurs (offres, suspension), produits, commandes, retraits, journal et exports. Pas d'accès à Équipe ni à Réglages.</li>
          <li>Toutes les actions sont inscrites dans le Journal avec l'adresse de l'admin.</li>
        </ul>
      </section>
      {toast}
    </div>
  );
}
