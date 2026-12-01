import { Download } from "lucide-react";
import { adminOrders } from "@/lib/admin-data";
import OrdersList from "@/components/admin/OrdersList";

export const metadata = { title: "Commandes" };

export default async function Page() {
  const rows = await adminOrders();
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Commandes</h1>
        <p className="mt-1 text-ink-2">Toutes les commandes passées sur les pages de vente.</p>
        </div>
        <a href="/admin/export/commandes" download className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-btn border border-line bg-white px-4 text-sm font-semibold hover:bg-page"><Download size={16} /> Exporter (Excel)</a>
      </div>
      <OrdersList rows={rows} />
    </div>
  );
}
