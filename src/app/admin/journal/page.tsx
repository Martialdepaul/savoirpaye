import { adminJournal } from "@/lib/admin-data";
import JournalList from "@/components/admin/JournalList";

export const metadata = { title: "Journal" };

export default async function Page() {
  const rows = await adminJournal();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Journal</h1>
        <p className="mt-1 text-ink-2">Toutes les actions de l'équipe : changements d'offre, suspensions, modération, commandes et retraits.</p>
      </div>
      <JournalList rows={rows} />
    </div>
  );
}
