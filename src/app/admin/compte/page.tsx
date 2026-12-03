import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import AdminAccount from "@/components/admin/AdminAccount";

export const metadata = { title: "Mon compte" };

export default async function Page() {
  const me = await requireAdmin();
  if (!me) notFound();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Mon compte</h1>
        <p className="mt-1 text-ink-2">Votre identité d'administrateur, votre mot de passe et votre session.</p>
      </div>
      <AdminAccount name={me.user.name} email={me.user.email} role={me.role} />
    </div>
  );
}
