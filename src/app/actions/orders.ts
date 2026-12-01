"use server";

// Commandes : création depuis la page de paiement (publique), puis suivi par le vendeur.
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { orders, product, shop, user, withdrawal } from "@/lib/db/schema";
import { getSession } from "@/lib/account";
import { getShopData, orderInfo, orderRef, payToFor, type PayTo } from "@/lib/store";
import { newOrderEmail, orderPaidEmail, orderReceivedEmail, partialPaymentEmail, paymentDeclaredEmail, sendEmail } from "@/lib/email";
import { paymentMethods, withdrawalFees } from "@/lib/mock-data";
import { MIN_WITHDRAWAL } from "@/lib/plans";
import { walletFrom } from "@/lib/wallet-data";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const txt = (s: unknown, max: number) => (typeof s === "string" ? s.trim().replace(/\s+/g, " ").slice(0, max) : "");
const METHODS = new Set(paymentMethods.map((m) => m.name));

/** Page de paiement : enregistre la commande (gratuite = accès immédiat) */
export async function createOrder(input: { productSlug: string; name: string; email: string; phone: string; method: string }): Promise<Result<{ ref: string; paid: boolean; orderId: string; payTo: PayTo | null }>> {
  const name = txt(input.name, 80);
  const email = txt(input.email, 120).toLowerCase();
  const phone = txt(input.phone, 30);
  if (name.length < 3) return { ok: false, error: "Indiquez votre nom complet." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { ok: false, error: "Saisissez une adresse e-mail valide." };
  if (phone.replace(/\D/g, "").length < 8) return { ok: false, error: "Saisissez un numéro de téléphone valide." };

  const [p] = await db
    .select({ p: product, sellerId: shop.userId, sellerName: user.name, sellerEmail: user.email, sellerPhone: user.phone, payouts: shop.payouts, shopName: shop.name })
    .from(product).innerJoin(shop, eq(product.shopId, shop.id)).innerJoin(user, eq(shop.userId, user.id))
    .where(eq(product.slug, txt(input.productSlug, 80))).limit(1);
  if (!p || p.p.status !== "En ligne") return { ok: false, error: "Ce produit n'est plus en vente." };

  const free = p.p.price === 0;
  const method = free ? "Gratuit" : txt(input.method, 40);
  if (!free && !METHODS.has(method)) return { ok: false, error: "Choisissez un moyen de paiement." };

  // Déjà acheté avec cette adresse : pas de doublon
  const [already] = await db.select({ id: orders.id, number: orders.number }).from(orders)
    .where(and(eq(orders.productId, p.p.id), eq(orders.buyerEmail, email), eq(orders.status, "Payé"))).limit(1);
  if (already) return { ok: false, error: "Vous avez déjà accès à ce produit avec cette adresse e-mail. Connectez-vous pour le retrouver dans « Mes achats »." };

  const id = crypto.randomUUID();
  const now = new Date();
  const [row] = await db.insert(orders).values({
    id, shopId: p.p.shopId, productId: p.p.id, productName: p.p.name, productType: p.p.type, amount: p.p.price,
    buyerName: name, buyerEmail: email, buyerPhone: phone, method, status: free ? "Payé" : "En attente", paidAt: free ? now : null,
  }).returning({ number: orders.number });

  const payout = free ? undefined : p.payouts.find((x) => x.method === method) ?? p.payouts[0];
  const payTo: PayTo | null = payout ? { method: payout.method, number: payout.number, shopName: p.shopName } : null;
  const info = { ref: orderRef(row.number), buyerName: name, buyerEmail: email, buyerPhone: phone, product: p.p.name, productType: p.p.type, amount: p.p.price, method, sellerName: p.sellerName, sellerPhone: p.sellerPhone };
  await Promise.all([
    sendEmail({ to: email, ...(free ? orderPaidEmail(info) : orderReceivedEmail(info, payTo, id)) }),
    sendEmail({ to: p.sellerEmail, ...newOrderEmail(info, free) }),
  ]);
  revalidatePath("/dashboard", "layout");
  return { ok: true, ref: info.ref, paid: free, orderId: id, payTo };
}

/**
 * Acheteur : après avoir envoyé l'argent, il indique l'ID de transaction reçu par SMS et le montant envoyé.
 * Le vendeur les compare avec son relevé Wave / Orange Money avant de valider. (L'id de commande, aléatoire,
 * n'est connu que de l'acheteur.)
 */
export async function declarePayment(orderId: string, input: { reference: string; amount: number }): Promise<Result> {
  const reference = txt(input.reference, 60);
  const amount = Math.round(Number(input.amount));
  if (reference.length < 4) return { ok: false, error: "Saisissez l'ID de la transaction reçu par SMS (ex. : PP230412.1530.A12345)." };
  if (!Number.isInteger(amount) || amount <= 0) return { ok: false, error: "Indiquez le montant envoyé en FCFA." };
  const o = await orderInfo(txt(orderId, 60));
  if (!o) return { ok: false, error: "Commande introuvable." };
  if (o.row.status !== "En attente") return { ok: false, error: o.row.status === "Payé" ? "Cette commande est déjà payée." : "Cette commande est annulée." };
  // Un même SMS de paiement ne peut pas servir pour deux commandes
  const [reused] = await db.select({ id: orders.id }).from(orders).where(and(eq(orders.paymentRef, reference), ne(orders.id, o.row.id))).limit(1);
  if (reused) return { ok: false, error: "Cet ID de transaction a déjà été utilisé pour une autre commande. Vérifiez le SMS de votre paiement." };
  await db.update(orders).set({ paymentRef: reference, declaredAmount: amount, declaredAt: new Date() }).where(eq(orders.id, o.row.id));
  const [seller] = await db.select({ email: user.email }).from(user).where(eq(user.id, o.ownerId)).limit(1);
  if (seller) await sendEmail({ to: seller.email, ...paymentDeclaredEmail(o.info, { reference, amount, remaining: o.row.amount - o.row.received }) });
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

async function ownOrder(orderId: string) {
  const session = await getSession();
  if (!session) return null;
  const o = await orderInfo(orderId);
  return o && o.ownerId === session.user.id ? o : null;
}

/**
 * Vendeur : enregistre l'argent réellement reçu (Wave, Orange Money…).
 * Montant complet (cumulé) → commande payée et accès envoyé. Montant partiel → la commande reste en attente
 * et l'acheteur reçoit un e-mail indiquant le reste à payer. Aucun accès n'est donné tant que tout n'est pas reçu.
 */
export async function markOrderPaid(orderId: string, amountReceived: number): Promise<Result<{ complete: boolean; remaining: number }>> {
  const o = await ownOrder(orderId);
  if (!o) return { ok: false, error: "Commande introuvable." };
  if (o.row.status !== "En attente") return { ok: false, error: "Seule une commande en attente peut recevoir un paiement." };
  const got = Math.round(Number(amountReceived));
  if (!Number.isInteger(got) || got <= 0) return { ok: false, error: "Indiquez le montant reçu en FCFA." };
  const received = o.row.received + got;
  const remaining = Math.max(0, o.row.amount - received);
  if (remaining === 0) {
    // Mise à jour conditionnelle : un double clic n'envoie pas deux fois l'accès
    const [done] = await db.update(orders).set({ status: "Payé", offPlatform: true, paidAt: new Date(), received })
      .where(and(eq(orders.id, orderId), eq(orders.status, "En attente"))).returning({ id: orders.id });
    if (!done) return { ok: false, error: "Cette commande vient d'être mise à jour. Rechargez la page." };
    await sendEmail({ to: o.row.buyerEmail, ...orderPaidEmail(o.info) });
  } else {
    await db.update(orders).set({ received, paymentRef: null, declaredAmount: null, declaredAt: null }).where(and(eq(orders.id, orderId), eq(orders.status, "En attente")));
    await sendEmail({ to: o.row.buyerEmail, ...partialPaymentEmail(o.info, { received, remaining }, orderId) });
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, complete: remaining === 0, remaining };
}

/** Vendeur : annule une commande en attente (paiement jamais reçu) */
export async function cancelOrder(orderId: string): Promise<Result> {
  const o = await ownOrder(orderId);
  if (!o) return { ok: false, error: "Commande introuvable." };
  if (o.row.status !== "En attente") return { ok: false, error: "Seule une commande en attente peut être annulée." };
  await db.update(orders).set({ status: "Annulé" }).where(eq(orders.id, orderId));
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

/** Vendeur : renvoie à l'acheteur l'e-mail de sa commande (accès si payée, récapitulatif sinon) */
export async function resendOrderEmail(orderId: string): Promise<Result> {
  const o = await ownOrder(orderId);
  if (!o) return { ok: false, error: "Commande introuvable." };
  if (o.row.status === "Annulé") return { ok: false, error: "Cette commande est annulée." };
  await sendEmail({ to: o.row.buyerEmail, ...(o.row.status === "Payé" ? orderPaidEmail(o.info) : orderReceivedEmail(o.info, await payToFor(o.row.shopId, o.row.method), o.row.id)) });
  return { ok: true };
}

/** Vendeur : demande de retrait du solde disponible (calculé côté serveur) */
export async function requestWithdrawal(input: { amount: number; method: string; number: string }): Promise<Result> {
  const session = await getSession();
  if (!session) return { ok: false, error: "Votre session a expiré." };
  const [s] = await db.select().from(shop).where(eq(shop.userId, session.user.id)).limit(1);
  if (!s) return { ok: false, error: "Créez d'abord votre boutique." };
  const amount = Math.round(Number(input.amount));
  const method = txt(input.method, 40);
  const number = txt(input.number, 40);
  if (!(method in withdrawalFees)) return { ok: false, error: "Choisissez un opérateur." };
  if (number.replace(/\D/g, "").length < 8) return { ok: false, error: "Saisissez un numéro valide." };
  if (!Number.isInteger(amount) || amount < MIN_WITHDRAWAL) return { ok: false, error: `Le retrait minimum est de ${MIN_WITHDRAWAL.toLocaleString("fr-FR")} FCFA.` };
  const data = await getShopData(s.id);
  const wallet = walletFrom(
    data.orders.map((o) => ({ ...o, date: new Date(o.date), paidAt: o.paidAt ? new Date(o.paidAt) : null })),
    data.withdrawals.map((w) => ({ ...w, date: new Date(w.date) })),
  );
  if (amount > wallet.available) return { ok: false, error: "Ce montant dépasse votre solde disponible." };
  await db.insert(withdrawal).values({ id: crypto.randomUUID(), shopId: s.id, amount, fee: Math.round(amount * withdrawalFees[method]), method, number });
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
