"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { adminSaveSettings } from "@/app/actions/admin";
import { aiText, UNLIMITED_AI, type PlatformSettings } from "@/lib/settings";
import { useToast } from "@/components/ui/Toast";

const PLANS = ["Starter", "Pro", "Business"] as const;
const input = "num w-full rounded-btn border border-line bg-white px-3 py-2.5 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 sm:text-sm";

function Field({ label, suffix, hint, value, onChange, step = 1, min = 0, max }: {
  label: string; suffix?: string; hint?: string; value: number; onChange: (n: number) => void; step?: number; min?: number; max?: number;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-semibold">{label}</span>
      <span className="flex items-center gap-2">
        <input type="number" inputMode="decimal" step={step} min={min} max={max} value={Number.isFinite(value) ? value : ""} onChange={(e) => onChange(Number(e.target.value))} className={input} />
        {suffix && <span className="shrink-0 text-sm text-ink-2">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-xs text-ink-2">{hint}</span>}
    </label>
  );
}

function Card({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-6">
      <h2 className="font-heading text-lg font-bold">{title}</h2>
      <p className="mt-1 text-sm text-ink-2">{text}</p>
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">{children}</div>
    </section>
  );
}

export default function SettingsForm({ initial }: { initial: PlatformSettings }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [s, setS] = useState(initial);
  const [busy, setBusy] = useState(false);
  const changed = JSON.stringify(s) !== JSON.stringify(initial);

  const save = async () => {
    if (!window.confirm("Enregistrer ces réglages ? Ils s'appliquent immédiatement à tout le site (page Tarifs, tableau de bord, limites).")) return;
    setBusy(true);
    const res = await adminSaveSettings(s);
    setBusy(false);
    notify(res.ok ? "Réglages enregistrés" : res.error);
    if (res.ok) router.refresh();
  };

  return (
    <div className="space-y-4">
      <Card title="Prix des abonnements" text="Prix mensuel affiché sur la page Tarifs et dans le tableau de bord des vendeurs.">
        <div className="min-w-0">
          <span className="mb-1 block text-sm font-semibold">Starter</span>
          <span className="flex min-h-11 items-center rounded-btn bg-page px-3 text-sm text-ink-2">Gratuit</span>
        </div>
        <Field label="Pro" suffix="FCFA" step={100} value={s.prices.Pro} onChange={(n) => setS({ ...s, prices: { ...s.prices, Pro: n } })} />
        <Field label="Business" suffix="FCFA" step={100} value={s.prices.Business} onChange={(n) => setS({ ...s, prices: { ...s.prices, Business: n } })} />
      </Card>
      <Card title="Commissions" text="Pourcentage prélevé par Savoirpay sur chaque vente encaissée par la plateforme (entre 0 et 50 %).">
        {PLANS.map((p) => (
          <Field key={p} label={p} suffix="%" step={0.5} max={50} value={s.commission[p]} onChange={(n) => setS({ ...s, commission: { ...s.commission, [p]: n } })} />
        ))}
      </Card>
      <Card title="Créateur IA" text={`Formations que chaque vendeur peut générer par mois. 0 = non inclus ; ${UNLIMITED_AI} ou plus = affiché « illimité ».`}>
        {PLANS.map((p) => (
          <Field key={p} label={p} hint={aiText(s.ai[p])} value={s.ai[p]} onChange={(n) => setS({ ...s, ai: { ...s.ai, [p]: n } })} />
        ))}
      </Card>
      <Card title="Limite de l'offre gratuite" text="Nombre de produits qu'un vendeur Starter peut avoir en ligne en même temps. Pro et Business : illimité.">
        <Field label="Produits en ligne (Starter)" min={1} value={s.starterProducts} onChange={(n) => setS({ ...s, starterProducts: n })} />
      </Card>
      <div className="sticky bottom-4 flex justify-end">
        <button onClick={save} disabled={busy || !changed} className="inline-flex min-h-12 items-center gap-2 rounded-btn bg-primary px-6 font-bold text-white shadow-lift hover:bg-primary-hover disabled:opacity-50">
          {busy ? <Loader2 size={17} className="animate-spin" /> : <Save size={17} />} Enregistrer les réglages
        </button>
      </div>
      {toast}
    </div>
  );
}
