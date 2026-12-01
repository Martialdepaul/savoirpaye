import { Download } from "lucide-react";
import { adminWithdrawals } from "@/lib/admin-data";
import WithdrawalsList from "@/components/admin/WithdrawalsList";

export const metadata = { title: "Retraits" };

export default async function Page() {
  const rows = await adminWithdrawals();
  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Retraits</h1>
        <p className="mt-1 text-ink-2">Envoyez l'argent par Mobile Money, puis cliquez sur « Envoyé » : le vendeur est prévenu par e-mail.</p>
        </div>
        <a href="/admin/export/retraits" download className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-btn border border-line bg-white px-4 text-sm font-semibold hover:bg-page"><Download size={16} /> Exporter (Excel)</a>
      </div>
      <WithdrawalsList rows={rows} />
    </div>
  );
}
