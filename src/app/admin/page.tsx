import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { adminOverview } from "@/lib/admin-data";
import { fcfa } from "@/lib/dashboard-data";

export const metadata = { title: "Vue d'ensemble" };

export default async function AdminHome() {
  const s = await adminOverview();
  const cards = [
    { label: "Utilisateurs", value: s.users.toLocaleString("fr-FR"), hint: `+${s.users7} ces 7 derniers jours`, href: "/admin/vendeurs" },
    { label: "Boutiques", value: s.shops.toLocaleString("fr-FR"), hint: `${s.pro} Pro · ${s.business} Business`, href: "/admin/vendeurs" },
    { label: "Produits en ligne", value: s.online.toLocaleString("fr-FR"), hint: "Visibles par le public", href: "/admin/produits" },
    { label: "Commandes", value: s.orders.toLocaleString("fr-FR"), hint: `${s.paidOrders} payées · ${s.ordersPending} en attente`, href: "/admin/commandes" },
    { label: "Ventes payées", value: fcfa(s.revenue), hint: `${fcfa(s.revenueMonth)} ce mois-ci`, href: "/admin/commandes" },
    { label: "Commissions Savoirpay", value: fcfa(s.commission), hint: "Sur les ventes encaissées par la plateforme", href: "/admin/commandes" },
    { label: "Retraits à traiter", value: s.withdrawalsPending.toLocaleString("fr-FR"), hint: `${fcfa(s.withdrawalsPendingAmount)} à envoyer`, href: "/admin/retraits", alert: s.withdrawalsPending > 0 },
    { label: "Créateur IA", value: s.aiMonth.toLocaleString("fr-FR"), hint: "Formations générées ce mois-ci", href: "/admin/produits" },
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Vue d'ensemble</h1>
        <p className="mt-1 text-ink-2">L'activité de toute la plateforme, en temps réel.</p>
      </div>
      <ul className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <li key={c.label}>
            <Link href={c.href} className={`group flex h-full flex-col rounded-card border bg-white p-4 shadow-soft hover:border-primary sm:p-5 ${c.alert ? "border-gold" : "border-line"}`}>
              <span className="text-sm text-ink-2">{c.label}</span>
              <span className="num mt-1 break-words font-heading text-2xl font-extrabold">{c.value}</span>
              <span className={`mt-1 text-xs ${c.alert ? "font-bold text-gold-ink" : "text-ink-2"}`}>{c.hint}</span>
              <ArrowRight size={15} className="mt-3 text-ink-2 transition-transform group-hover:translate-x-1 group-hover:text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
