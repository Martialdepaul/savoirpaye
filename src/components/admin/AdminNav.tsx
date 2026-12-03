"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Banknote, KeyRound, History, LayoutDashboard, Package, Settings, ShieldCheck, ShoppingBag, Users } from "lucide-react";

const items = [
  { label: "Vue d'ensemble", href: "/admin", icon: LayoutDashboard },
  { label: "Vendeurs", href: "/admin/vendeurs", icon: Users },
  { label: "Produits", href: "/admin/produits", icon: Package },
  { label: "Commandes", href: "/admin/commandes", icon: ShoppingBag },
  { label: "Retraits", href: "/admin/retraits", icon: Banknote },
  { label: "Journal", href: "/admin/journal", icon: History },
  { label: "Équipe", href: "/admin/equipe", icon: ShieldCheck, principal: true },
  { label: "Réglages", href: "/admin/reglages", icon: Settings, principal: true },
];

export default function AdminNav({ pendingWithdrawals, principal }: { pendingWithdrawals: number; principal: boolean }) {
  const path = usePathname();
  return (
    <div className="flex items-center gap-2">
      <nav aria-label="Administration" className="-mx-4 flex min-w-0 flex-1 gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {items.filter((i) => principal || !("principal" in i)).map((i) => {
          const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
          return (
            <Link
              key={i.href}
              href={i.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2 rounded-btn px-3 text-sm font-semibold ${active ? "bg-primary text-white" : "text-ink-2 hover:bg-mint hover:text-ink"}`}
            >
              <i.icon size={16} /> {i.label}
              {i.href === "/admin/retraits" && pendingWithdrawals > 0 && (
                <span className={`num rounded-full px-1.5 text-xs ${active ? "bg-white/25" : "bg-gold-light text-gold-ink"}`}>{pendingWithdrawals}</span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function BackToDashboard() {
  return (
    <div className="flex items-center gap-1">
    <Link href="/dashboard/parametres?onglet=securite" className="inline-flex min-h-11 items-center gap-1.5 rounded-btn px-2 text-sm font-semibold text-ink-2 hover:text-ink" aria-label="Mon mot de passe">
      <KeyRound size={16} /> <span className="hidden sm:inline">Mot de passe</span>
    </Link>
    <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 rounded-btn px-2 text-sm font-semibold text-ink-2 hover:text-ink">
      <ArrowLeft size={16} /> <span className="hidden sm:inline">Mon tableau de bord</span>
    </Link>
    </div>
  );
}
