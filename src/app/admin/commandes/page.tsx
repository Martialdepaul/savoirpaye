import { adminOrders } from "@/lib/admin-data";
import OrdersList from "@/components/admin/OrdersList";

export const metadata = { title: "Commandes" };

export default async function Page() {
  const rows = await adminOrders();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Commandes</h1>
        <p className="mt-1 text-ink-2">Toutes les commandes passées sur les pages de vente.</p>
      </div>
      <OrdersList rows={rows} />
    </div>
  );
}
