"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { GrowthPoint } from "@/lib/admin-data";
import { fcfa } from "@/lib/dashboard-data";

// Une série par graphique (pas de légende : le titre la nomme), une seule teinte, grille discrète.
const INK_2 = "#52615A";
const GRID = "#E3EBE7";

const charts: { key: "signups" | "orders" | "revenue"; title: string; color: string; format: (n: number) => string; short: (n: number) => string }[] = [
  { key: "signups", title: "Inscriptions par mois", color: "#0d4d3b", format: (n) => `${n} inscription${n > 1 ? "s" : ""}`, short: (n) => String(n) },
  { key: "orders", title: "Commandes par mois", color: "#0d4d3b", format: (n) => `${n} commande${n > 1 ? "s" : ""}`, short: (n) => String(n) },
  {
    key: "revenue", title: "Ventes payées par mois", color: "#0d4d3b", format: fcfa,
    short: (n) => (n >= 1_000_000 ? `${Math.round(n / 100_000) / 10} M` : n >= 1000 ? `${Math.round(n / 1000)} k` : String(n)),
  },
];

function ChartTip({ active, payload, format }: { active?: boolean; payload?: { payload: GrowthPoint; value: number }[]; format: (n: number) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-btn border border-line bg-white px-3 py-2 text-sm shadow-soft">
      <div className="text-xs text-ink-2">{payload[0].payload.label}</div>
      <div className="num font-bold text-ink">{format(payload[0].value)}</div>
    </div>
  );
}

export default function GrowthCharts({ data }: { data: GrowthPoint[] }) {
  const [table, setTable] = useState(false);
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-bold">Évolution sur 12 mois</h2>
        <button onClick={() => setTable(!table)} aria-pressed={table} className="min-h-11 rounded-btn border border-line bg-white px-3 text-sm font-semibold hover:bg-page">
          {table ? "Voir les graphiques" : "Voir le tableau"}
        </button>
      </div>
      {table ? (
        <div className="overflow-x-auto rounded-card border border-line bg-white shadow-soft">
          <table className="w-full min-w-[420px] text-sm">
            <thead>
              <tr className="border-b border-line text-left">
                <th scope="col" className="px-4 py-3">Mois</th>
                <th scope="col" className="px-4 py-3 text-right">Inscriptions</th>
                <th scope="col" className="px-4 py-3 text-right">Commandes</th>
                <th scope="col" className="px-4 py-3 text-right">Ventes payées</th>
              </tr>
            </thead>
            <tbody className="num divide-y divide-line">
              {data.map((d) => (
                <tr key={d.key}>
                  <th scope="row" className="px-4 py-2.5 text-left font-medium">{d.label}</th>
                  <td className="px-4 py-2.5 text-right">{d.signups}</td>
                  <td className="px-4 py-2.5 text-right">{d.orders}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">{fcfa(d.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {charts.map((c) => {
            const total = data.reduce((s, d) => s + d[c.key], 0);
            return (
              <div key={c.key} className="min-w-0 rounded-card border border-line bg-white p-4 shadow-soft">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold">{c.title}</h3>
                  <span className="num whitespace-nowrap text-xs text-ink-2">Total {c.key === "revenue" ? fcfa(total) : total}</span>
                </div>
                <div className="mt-3 h-44 w-full" role="img" aria-label={`${c.title} sur les 12 derniers mois, total ${c.format(total)}`}>
                  <ResponsiveContainer>
                    <BarChart data={data} margin={{ top: 4, right: 0, left: -8, bottom: 0 }} barCategoryGap="28%">
                      <CartesianGrid stroke={GRID} vertical={false} />
                      <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: INK_2, fontSize: 11 }} interval="preserveStartEnd" minTickGap={16} />
                      <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={40} tick={{ fill: INK_2, fontSize: 11 }} tickFormatter={c.short} />
                      <Tooltip cursor={{ fill: "rgba(13,77,59,0.06)" }} content={<ChartTip format={c.format} />} />
                      <Bar dataKey={c.key} fill={c.color} radius={[4, 4, 0, 0]} maxBarSize={22} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
