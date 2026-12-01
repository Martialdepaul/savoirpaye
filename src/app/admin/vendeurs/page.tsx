import { adminSellers } from "@/lib/admin-data";
import SellersList from "@/components/admin/SellersList";

export const metadata = { title: "Vendeurs" };

export default async function Page() {
  const rows = await adminSellers();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Vendeurs et utilisateurs</h1>
        <p className="mt-1 text-ink-2">Tous les comptes inscrits. Changez l'offre d'un vendeur quand il a réglé son abonnement.</p>
      </div>
      <SellersList rows={rows} />
    </div>
  );
}
