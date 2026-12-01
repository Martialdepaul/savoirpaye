"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { generateCourse } from "@/app/actions/ai";

const input = "w-full rounded-btn border border-line bg-white px-4 py-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 sm:text-sm";
const levels = ["Débutant", "Intermédiaire", "Avancé"];
const steps = ["Construction du plan de cours…", "Rédaction des leçons…", "Écriture de la page de vente…", "Dernières vérifications…"];
const examples = ["Lancer son activité de pâtisserie à domicile", "Gérer ses finances personnelles avec un petit salaire", "Vendre sur WhatsApp et Facebook"];

export default function AiCreator({ used, limit, plan, configured }: { used: number; limit: number; plan: string; configured: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState({ topic: "", audience: "", level: "Débutant", modules: 3, price: 5000 });
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const left = Math.max(0, limit - used);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.topic.trim().length < 5) return setError("Décrivez le sujet de votre formation en quelques mots.");
    setBusy(true);
    setError("");
    setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(s + 1, steps.length - 1)), 9000);
    const res = await generateCourse(form);
    clearInterval(timer);
    if (!res.ok) { setBusy(false); return setError(res.error); }
    router.push(`/dashboard/produits/${res.id}/modifier`);
  };

  if (!configured) {
    return (
      <div className="rounded-card border border-line bg-white p-6 text-center shadow-soft">
        <p className="font-heading font-bold">Le Créateur IA est en cours d'activation</p>
        <p className="mt-1 text-sm text-ink-2">Il sera disponible très bientôt. En attendant, créez votre formation dans l'éditeur.</p>
        <Link href="/dashboard/produits/nouveau?type=formation" className="mt-4 inline-flex min-h-11 items-center rounded-btn bg-primary px-5 font-semibold text-white hover:bg-primary-hover">Créer une formation</Link>
      </div>
    );
  }

  if (busy) {
    return (
      <div className="flex flex-col items-center rounded-card border border-line bg-white p-8 text-center shadow-soft sm:p-12" aria-live="polite">
        <span className="flex size-16 items-center justify-center rounded-full bg-ai-light text-ai"><Loader2 size={30} className="animate-spin" /></span>
        <p className="mt-5 font-heading text-xl font-bold">{steps[step]}</p>
        <p className="mt-2 max-w-sm text-sm text-ink-2">Comptez 30 secondes à 2 minutes. Ne fermez pas cette page : votre formation s'ouvrira dans l'éditeur.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5 rounded-card border border-line bg-white p-5 shadow-soft sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-xl font-bold">Décrivez votre formation</h2>
        <span className="rounded-full bg-ai-light px-3 py-1 text-xs font-bold text-ai">{left} / {limit} ce mois-ci · {plan}</span>
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Sujet de la formation</span>
        <textarea required rows={2} maxLength={200} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={input} placeholder="Ex. : Lancer son activité de pâtisserie à domicile" />
      </label>
      <div className="flex flex-wrap gap-2">
        {examples.map((x) => (
          <button key={x} type="button" onClick={() => setForm({ ...form, topic: x })} className="min-h-9 rounded-full border border-line px-3 text-xs text-ink-2 hover:border-ai hover:text-ai">{x}</button>
        ))}
      </div>
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold">Public visé <span className="font-normal text-ink-2">(facultatif)</span></span>
        <input maxLength={150} value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })} className={input} placeholder="Ex. : femmes qui veulent un revenu complémentaire" />
      </label>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Niveau</span>
          <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={input}>
            {levels.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Modules</span>
          <select value={form.modules} onChange={(e) => setForm({ ...form, modules: Number(e.target.value) })} className={input}>
            {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} modules ({n * 3} leçons)</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold">Prix (FCFA)</span>
          <input type="number" inputMode="numeric" min={0} step={500} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className={input} />
        </label>
      </div>
      {error && <p role="alert" className="rounded-btn bg-[#FCEDED] px-4 py-3 text-sm font-semibold text-danger">{error}</p>}
      <button type="submit" disabled={left === 0} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-btn bg-ai px-6 font-bold text-white hover:opacity-90 disabled:opacity-50 sm:w-auto">
        <Sparkles size={18} /> Générer ma formation
      </button>
      <p className="text-xs text-ink-2">La formation est créée en brouillon : relisez-la, ajoutez vos vidéos si vous le souhaitez, puis publiez-la. Rien n'est mis en ligne sans vous.</p>
    </form>
  );
}
