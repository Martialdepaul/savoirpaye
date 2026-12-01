import { adminWithdrawals } from "@/lib/admin-data";
import WithdrawalsList from "@/components/admin/WithdrawalsList";

export const metadata = { title: "Retraits" };

export default async function Page() {
  const rows = await adminWithdrawals();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Retraits</h1>
        <p className="mt-1 text-ink-2">Envoyez l'argent par Mobile Money, puis cliquez sur « Envoyé » : le vendeur est prévenu par e-mail.</p>
      </div>
      <WithdrawalsList rows={rows} />
    </div>
  );
}
