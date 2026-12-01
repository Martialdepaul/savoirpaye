"use client";

import { Search } from "lucide-react";

/** Barre de recherche + filtres en pastilles, partagés par les listes de l'administration */
export function ListToolbar({ query, onQuery, placeholder, filters, filter, onFilter }: {
  query: string; onQuery: (q: string) => void; placeholder: string;
  filters?: { id: string; label: string; count?: number }[]; filter?: string; onFilter?: (f: string) => void;
}) {
  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">Rechercher</span>
        <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-2" />
        <input type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder}
          className="w-full rounded-btn border border-line bg-white py-3 pl-10 pr-4 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 sm:text-sm" />
      </label>
      {filters && (
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
          {filters.map((f) => (
            <button key={f.id} type="button" onClick={() => onFilter?.(f.id)} aria-pressed={filter === f.id}
              className={`min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-semibold ${filter === f.id ? "border-primary bg-primary text-white" : "border-line bg-white text-ink-2 hover:text-ink"}`}>
              {f.label}{f.count !== undefined && <span className="num ml-1 opacity-75">{f.count}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

const tones: Record<string, string> = {
  green: "bg-primary-light text-primary",
  gold: "bg-gold-light text-gold-ink",
  red: "bg-[#FCEDED] text-danger",
  grey: "bg-page text-ink-2",
  ai: "bg-ai-light text-ai",
};

export function Badge({ tone = "grey", children }: { tone?: string; children: React.ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${tones[tone] ?? tones.grey}`}>{children}</span>;
}

const statusTones: Record<string, string> = {
  "Payé": "green", "En ligne": "green", "Traité": "green",
  "En attente": "gold", "Brouillon": "grey",
  "Annulé": "red", "Archivé": "red", "Refusé": "red",
};
export const statusTone = (s: string) => statusTones[s] ?? "grey";

export function EmptyRow({ text }: { text: string }) {
  return <p className="rounded-card border border-dashed border-line bg-white p-8 text-center text-sm text-ink-2">{text}</p>;
}

/** Recherche insensible aux accents et à la casse */
export const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export const matches = (q: string, ...fields: (string | null | undefined)[]) => !q.trim() || fields.some((f) => f && norm(f).includes(norm(q.trim())));

export const shortDate = (iso: string) => new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
