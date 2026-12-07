"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, History, LayoutDashboard, Package, Settings, ShieldCheck, ShoppingBag, Store, UserRound, Users } from "lucide-react";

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
      {/* Onglets sur plusieurs lignes si besoin : tous visibles sur mobile, sans défilement caché */}
      <nav aria-label="Administration" className="flex min-w-0 flex-1 flex-wrap gap-1 pb-1">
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

/** Liens de l'en-tête : compte de l'admin, et sa boutique seulement s'il est aussi vendeur */
export function AdminHeaderLinks({ hasShop }: { hasShop: boolean }) {
  const path = usePathname();
  const link = "inline-flex min-h-11 items-center gap-1.5 rounded-btn px-2 text-sm font-semibold hover:text-ink";
  return (
    <div className="flex items-center gap-1">
      {hasShop && (
        <Link href="/dashboard" className={`${link} text-ink-2`}>
          <Store size={16} /> <span className="hidden sm:inline">Ma boutique</span>
        </Link>
      )}
      <Link href="/admin/compte" aria-current={path === "/admin/compte" ? "page" : undefined} className={`${link} ${path === "/admin/compte" ? "text-primary" : "text-ink-2"}`}>
        <UserRound size={16} /> <span className="hidden sm:inline">Mon compte</span>
      </Link>
    </div>
  );
}
