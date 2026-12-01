import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import Logo from "@/components/ui/Logo";
import PaymentPanel from "@/components/checkout/PaymentPanel";
import { orderInfo, payToFor } from "@/lib/store";
import { fcfa } from "@/lib/dashboard-data";

// Page de suivi d'une commande, ouverte depuis le lien de l'e-mail (l'id de commande, aléatoire, sert de clé)
export const metadata: Metadata = { title: "Ma commande", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const o = await orderInfo(id);
  if (!o) notFound();
  const { row, info } = o;
  const pending = row.status === "En attente";
  const payTo = pending ? await payToFor(row.shopId, row.method) : null;

  return (
    <div className="flex min-h-screen flex-col bg-page px-4 py-6">
      <header className="mx-auto w-full max-w-md"><Logo /></header>
      <main className="mx-auto w-full max-w-md flex-1 py-8 text-center">
        <span className={`mx-auto flex size-16 items-center justify-center rounded-full ${row.status === "Payé" ? "bg-[#ECF8EF] text-success" : pending ? "bg-[#FDF3E3] text-pending" : "bg-[#FCEDED] text-danger"}`}>
          {row.status === "Payé" ? <CheckCircle2 size={32} /> : pending ? <Clock size={30} /> : <XCircle size={30} />}
        </span>
        <h1 className="mt-5 font-heading text-2xl font-extrabold">
          {row.status === "Payé" ? "Paiement confirmé" : pending ? "Paiement en attente" : "Commande annulée"}
        </h1>
        <p className="mt-2 text-ink-2">
          {row.status === "Payé"
            ? "Votre accès vous a été envoyé par e-mail. Retrouvez votre achat dans « Mes achats »."
            : pending ? "Votre accès est envoyé par e-mail dès que le vendeur a vérifié la réception du montant complet." : "Cette commande a été annulée. Contactez le vendeur pour toute question."}
        </p>
        <dl className="num mt-6 divide-y divide-line rounded-card border border-line bg-white text-left text-sm shadow-soft">
          {[["Référence", info.ref], ["Produit", info.product], ["Vendeur", info.sellerName], ["Paiement", info.method], ["Montant", fcfa(info.amount)], ...(row.received > 0 && pending ? [["Déjà reçu", fcfa(row.received)]] : [])].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 px-4 py-3">
              <dt className="shrink-0 text-ink-2">{k}</dt>
              <dd className="min-w-0 break-words text-right font-semibold">{v}</dd>
            </div>
          ))}
        </dl>
        {pending && (
          <div className="mt-6">
            <PaymentPanel orderId={row.id} orderRef={info.ref} amount={row.amount} received={row.received} payTo={payTo}
              declared={row.paymentRef && row.declaredAmount ? { reference: row.paymentRef, amount: row.declaredAmount } : null} />
          </div>
        )}
        {row.status === "Payé" && (
          <Link href="/dashboard/mes-formations" className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-btn bg-primary px-6 font-semibold text-white hover:bg-primary-hover">Accéder à mes achats</Link>
        )}
      </main>
    </div>
  );
}
