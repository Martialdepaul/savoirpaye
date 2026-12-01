import { adminProducts } from "@/lib/admin-data";
import ProductsList from "@/components/admin/ProductsList";

export const metadata = { title: "Produits" };

export default async function Page() {
  const rows = await adminProducts();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Produits</h1>
        <p className="mt-1 text-ink-2">Tous les produits de la plateforme. Retirez de la vente un contenu qui ne respecte pas les conditions d'utilisation.</p>
      </div>
      <ProductsList rows={rows} />
    </div>
  );
}
