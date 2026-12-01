import { Download } from "lucide-react";
import { adminProducts } from "@/lib/admin-data";
import ProductsList from "@/components/admin/ProductsList";

export const metadata = { title: "Produits" };

export default async function Page() {
  const rows = await adminProducts();
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Produits</h1>
        <p className="mt-1 text-ink-2">Tous les produits de la plateforme. Retirez de la vente un contenu qui ne respecte pas les conditions d'utilisation.</p>
        </div>
        <a href="/admin/export/produits" download className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-btn border border-line bg-white px-4 text-sm font-semibold hover:bg-page"><Download size={16} /> Exporter (Excel)</a>
      </div>
      <ProductsList rows={rows} />
    </div>
  );
}
