import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { count, eq } from "drizzle-orm";
import { adminSession } from "@/lib/admin";
import { getShopByUser } from "@/lib/account";
import { db } from "@/lib/db";
import { withdrawal } from "@/lib/db/schema";
import Logo from "@/components/ui/Logo";
import AdminNav, { AdminHeaderLinks } from "@/components/admin/AdminNav";
import VerifyAdminEmail from "@/components/admin/VerifyAdminEmail";

export const metadata: Metadata = { title: { template: "%s · Admin Savoirpay", default: "Administration" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Réservé aux admins (ADMIN_EMAILS ou équipe) ; pour les autres, la page n'existe pas (404).
// Un admin dont l'adresse n'est pas encore vérifiée ne voit que l'écran de vérification.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await adminSession();
  if (!admin) notFound();
  if (!admin.verified) return <VerifyAdminEmail email={admin.user.email} />;
  const [[{ n }], shop] = await Promise.all([
    db.select({ n: count() }).from(withdrawal).where(eq(withdrawal.status, "En attente")),
    getShopByUser(admin.user.id),
  ]);
  return (
    <div className="min-h-screen bg-page">
      <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-6xl space-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <Logo />
              <span className="rounded-md bg-forest px-2 py-0.5 text-xs font-bold text-white">{admin.role === "principal" ? "Admin principal" : "Admin"}</span>
            </div>
            <AdminHeaderLinks hasShop={!!shop} />
          </div>
          <AdminNav pendingWithdrawals={n} principal={admin.role === "principal"} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">{children}</main>
    </div>
  );
}
