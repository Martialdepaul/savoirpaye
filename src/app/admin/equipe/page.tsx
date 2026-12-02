import { notFound } from "next/navigation";
import { requirePrincipal } from "@/lib/admin";
import { adminTeam } from "@/lib/admin-data";
import TeamManager from "@/components/admin/TeamManager";

export const metadata = { title: "Équipe" };

// Réservé à l'admin principal : les autres admins ne voient pas cette page (404)
export default async function Page() {
  const me = await requirePrincipal();
  if (!me) notFound();
  const team = await adminTeam();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Équipe</h1>
        <p className="mt-1 text-ink-2">Nommez les personnes qui vous aident à gérer Savoirpay, et retirez-les quand elles n'en ont plus besoin.</p>
      </div>
      <TeamManager team={team} me={me.user.email} />
    </div>
  );
}
