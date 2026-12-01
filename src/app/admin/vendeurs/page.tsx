import { Download } from "lucide-react";
import { adminSellers } from "@/lib/admin-data";
import SellersList from "@/components/admin/SellersList";

export const metadata = { title: "Vendeurs" };

export default async function Page() {
  const rows = await adminSellers();
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Vendeurs et utilisateurs</h1>
        <p className="mt-1 text-ink-2">Tous les comptes inscrits. Changez l'offre d'un vendeur quand il a réglé son abonnement.</p>
        </div>
        <a href="/admin/export/vendeurs" download className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-btn border border-line bg-white px-4 text-sm font-semibold hover:bg-page"><Download size={16} /> Exporter (Excel)</a>
      </div>
      <SellersList rows={rows} />
    </div>
  );
}
