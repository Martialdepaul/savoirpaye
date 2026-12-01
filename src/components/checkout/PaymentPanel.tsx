"use client";

import { useState } from "react";
import { CheckCircle2, Copy, Loader2, ShieldCheck } from "lucide-react";
import { declarePayment } from "@/app/actions/orders";
import type { PayTo } from "@/lib/store";
import { fcfa } from "@/lib/dashboard-data";

/**
 * Commande en attente : comment payer (montant exact, numéro du vendeur, référence en motif),
 * puis déclaration du paiement (ID de transaction + montant) que le vendeur vérifie avant de donner l'accès.
 */
export default function PaymentPanel({ orderId, orderRef, amount, received, payTo, declared }: {
  orderId: string; orderRef: string; amount: number; received: number; payTo: PayTo | null;
  declared?: { reference: string; amount: number } | null;
}) {
  const remaining = Math.max(0, amount - received);
  const [form, setForm] = useState({ reference: "", amount: String(remaining) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(declared ?? null);
  const [copied, setCopied] = useState("");

  const copy = (v: string) => navigator.clipboard.writeText(v).then(() => { setCopied(v); setTimeout(() => setCopied(""), 1800); }, () => {});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await declarePayment(orderId, { reference: form.reference, amount: Number(form.amount) }).catch(() => null);
    setBusy(false);
    if (!res || !res.ok) return setError(res && !res.ok ? res.error : "Connexion impossible. Réessayez.");
    setSent({ reference: form.reference.trim(), amount: Number(form.amount) });
  };

  const input = "w-full rounded-btn border border-line bg-white px-4 py-3 text-base focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 sm:text-sm";
  const CopyBtn = ({ v, label }: { v: string; label: string }) => (
    <button type="button" onClick={() => copy(v)} aria-label={`Copier ${label}`} className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink-2 hover:bg-page hover:text-primary">
      {copied === v ? <CheckCircle2 size={15} className="text-success" /> : <Copy size={15} />}
    </button>
  );

  return (
    <div className="space-y-4 text-left">
      {payTo && (
        <section className="rounded-card border border-gold bg-gold-light/40 p-4">
          <h2 className="font-heading font-bold">Comment payer</h2>
          <ol className="mt-3 space-y-3 text-sm">
            <li className="flex gap-3">
              <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">1</span>
              <div className="min-w-0 flex-1">
                Envoyez <strong>exactement</strong> par <strong>{payTo.method}</strong> :
                <div className="mt-1 flex items-center justify-between gap-2 rounded-btn bg-white px-3 py-1.5">
                  <span className="num font-heading text-lg font-extrabold text-gold-ink">{fcfa(remaining)}</span>
                  <CopyBtn v={String(remaining)} label="le montant" />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded-btn bg-white px-3 py-1.5">
                  <span className="min-w-0"><span className="num block font-bold">{payTo.number}</span><span className="block truncate text-xs text-ink-2">{payTo.shopName}</span></span>
                  <CopyBtn v={payTo.number.replace(/\s/g, "")} label="le numéro" />
                </div>
                {received > 0 && <p className="mt-1 text-xs text-ink-2">Déjà reçu : {fcfa(received)} sur {fcfa(amount)}.</p>}
              </div>
            </li>
            <li className="flex gap-3">
              <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">2</span>
              <span>Si l'application le permet, écrivez <strong className="num">{orderRef}</strong> en motif.</span>
            </li>
            <li className="flex gap-3">
              <span className="num flex size-6 shrink-0 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">3</span>
              <span>Saisissez ci-dessous l'<strong>ID de transaction</strong> reçu par SMS.</span>
            </li>
          </ol>
        </section>
      )}

      {sent ? (
        <p className="flex items-start gap-2 rounded-btn bg-[#ECF8EF] p-3 text-sm">
          <ShieldCheck size={17} className="mt-0.5 shrink-0 text-success" />
          <span>Paiement déclaré ({fcfa(sent.amount)}, ID <span className="num break-all font-semibold">{sent.reference}</span>). Le vendeur vérifie la réception puis vous recevez votre accès par e-mail.</span>
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3 rounded-card border border-line bg-white p-4 shadow-soft">
          <h2 className="font-heading font-bold">J'ai payé</h2>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">ID de la transaction (SMS de confirmation)</span>
            <input required minLength={4} maxLength={60} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className={`${input} num`} placeholder="Ex. : PP230412.1530.A12345" autoComplete="off" />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Montant envoyé (FCFA)</span>
            <input required type="number" inputMode="numeric" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className={`${input} num`} />
          </label>
          {Number(form.amount) > 0 && Number(form.amount) < remaining && (
            <p className="text-sm font-semibold text-pending">Ce montant est inférieur au reste à payer ({fcfa(remaining)}) : l'accès ne sera donné qu'une fois la totalité reçue.</p>
          )}
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-btn bg-primary px-6 font-semibold text-white hover:bg-primary-hover disabled:opacity-60">
            {busy && <Loader2 size={17} className="animate-spin" />} Envoyer la preuve de paiement
          </button>
        </form>
      )}
    </div>
  );
}
