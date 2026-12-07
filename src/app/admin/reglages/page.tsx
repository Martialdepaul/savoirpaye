import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import PrincipalOnly from "@/components/admin/PrincipalOnly";
import { getSettings } from "@/lib/settings-server";
import SettingsForm from "@/components/admin/SettingsForm";

export const metadata = { title: "Réglages" };

export default async function Page() {
  const me = await requireAdmin();
  if (!me) notFound();
  if (me.role !== "principal") return <PrincipalOnly page="Réglages" email={me.user.email} />;
  const settings = await getSettings();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Réglages</h1>
        <p className="mt-1 text-ink-2">Prix, commissions et limites des offres. Les changements s'appliquent tout de suite au site et sont inscrits dans le journal.</p>
      </div>
      <SettingsForm initial={settings} />
    </div>
  );
}
