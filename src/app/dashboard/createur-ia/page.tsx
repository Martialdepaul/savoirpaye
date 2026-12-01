import { FileText, ListChecks, Sparkles, Wand2 } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import AiCreator from "@/components/ai/AiCreator";
import { aiQuota } from "@/app/actions/ai";
import { aiConfigured } from "@/lib/ai";

export const metadata = { title: "Créateur IA" };
export const dynamic = "force-dynamic";
// La génération d'une formation complète peut prendre jusqu'à deux minutes (voir BUDGET_MS de lib/ai.ts)
export const maxDuration = 120;

const features = [
  { icon: ListChecks, title: "Plan de cours", text: "Modules et leçons proposés à partir de votre sujet et de votre public." },
  { icon: FileText, title: "Textes des leçons", text: "Un premier jet de chaque leçon, que vous relisez et adaptez." },
  { icon: Wand2, title: "Page de vente", text: "Accroche, description et points clés rédigés pour donner envie d'acheter." },
];

export default async function CreateurIaPage() {
  const quota = await aiQuota();
  return (
    <DashboardShell active="Créateur IA">
      <main className="mx-auto max-w-3xl space-y-6 px-4 pb-32 pt-6 sm:px-8 lg:pb-12">
        <header className="flex items-start gap-4">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ai-light text-ai"><Sparkles size={22} /></span>
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-extrabold sm:text-3xl">Créateur IA</h1>
            <p className="mt-1 text-ink-2">Donnez un sujet : l'IA prépare le plan, les leçons et la page de vente de votre formation en une à deux minutes.</p>
          </div>
        </header>
        <AiCreator used={quota?.used ?? 0} limit={quota?.limit ?? 0} plan={quota?.plan ?? "Starter"} configured={aiConfigured() && !!quota} />
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {features.map((f) => (
            <li key={f.title} className="rounded-card border border-line bg-white p-5 shadow-soft">
              <span className="flex size-10 items-center justify-center rounded-xl bg-ai-light text-ai"><f.icon size={19} /></span>
              <p className="mt-3 font-heading font-bold">{f.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-2">{f.text}</p>
            </li>
          ))}
        </ul>
      </main>
    </DashboardShell>
  );
}
