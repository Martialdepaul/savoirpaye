"use server";

// Actions de l'espace d'administration : chaque appel revérifie que l'utilisateur est administrateur
// et laisse une trace dans le journal (table admin_log).
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { adminLog, orders, product, session, shop, user, withdrawal } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/admin";
import { productUrl, type ProductType } from "@/lib/catalog";
import { orderPaidEmail, orderReceivedEmail, sendEmail, withdrawalEmail } from "@/lib/email";
import { orderInfo } from "@/lib/store";

type Result = { ok: true } | { ok: false; error: string };
const DENIED: Result = { ok: false, error: "Accès réservé aux administrateurs." };
const PLANS = new Set(["Starter", "Pro", "Business"]);

async function log(adminEmail: string, action: string, target: string) {
  await db.insert(adminLog).values({ id: crypto.randomUUID(), adminEmail, action, target });
}

const done = () => { revalidatePath("/admin", "layout"); revalidatePath("/dashboard", "layout"); };

/**
 * Change l'offre d'une boutique (abonnement réglé hors plateforme).
 * months : durée de l'abonnement payé (1 à 24) ; 0 = sans échéance. Starter efface l'échéance.
 */
export async function adminSetPlan(shopId: string, plan: string, months = 1): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return DENIED;
  if (!PLANS.has(plan)) return { ok: false, error: "Offre inconnue." };
  const m = Math.round(Number(months));
  if (!(m >= 0 && m <= 24)) return { ok: false, error: "Durée invalide." };
  const [current] = await db.select({ name: shop.name, plan: shop.plan, planUntil: shop.planUntil }).from(shop).where(eq(shop.id, shopId)).limit(1);
  if (!current) return { ok: false, error: "Boutique introuvable." };

  let planUntil: Date | null = null;
  if (plan !== "Starter" && m > 0) {
    // Renouvellement de la même offre encore active : on prolonge à partir de l'échéance actuelle
    const from = current.plan === plan && current.planUntil && current.planUntil > new Date() ? new Date(current.planUntil) : new Date();
    from.setMonth(from.getMonth() + m);
    planUntil = from;
  }
  await db.update(shop).set({ plan, planUntil }).where(eq(shop.id, shopId));
  await log(admin.user.email, `Offre ${plan}${planUntil ? ` jusqu'au ${planUntil.toLocaleDateString("fr-FR")}` : plan === "Starter" ? "" : " sans échéance"}`, `Boutique ${current.name}`);
  done();
  return { ok: true };
}

/** Suspend (ou rétablit) un compte : plus de connexion, sessions fermées, produits retirés de la vente */
export async function adminSetBanned(userId: string, banned: boolean, reason = ""): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return DENIED;
  if (userId === admin.user.id) return { ok: false, error: "Vous ne pouvez pas suspendre votre propre compte." };
  const [u] = await db.update(user).set({ banned, banReason: banned ? reason.trim().slice(0, 300) || null : null }).where(eq(user.id, userId)).returning({ email: user.email });
  if (!u) return { ok: false, error: "Utilisateur introuvable." };
  if (banned) {
    await db.delete(session).where(eq(session.userId, userId));
    const [s] = await db.select({ id: shop.id, slug: shop.slug }).from(shop).where(eq(shop.userId, userId)).limit(1);
    if (s) {
      await db.update(product).set({ status: "Brouillon" }).where(and(eq(product.shopId, s.id), eq(product.status, "En ligne")));
      revalidatePath(`/boutique/${s.slug}`);
    }
  }
  await log(admin.user.email, banned ? `Compte suspendu${reason.trim() ? ` (${reason.trim().slice(0, 120)})` : ""}` : "Compte rétabli", u.email);
  done();
  return { ok: true };
}

/** Modération : retire un produit de la vente (Archivé) ou le remet en brouillon */
export async function adminSetProductStatus(productId: string, status: "Archivé" | "Brouillon"): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return DENIED;
  if (status !== "Archivé" && status !== "Brouillon") return { ok: false, error: "Statut inconnu." };
  const [p] = await db.update(product).set({ status }).where(eq(product.id, productId)).returning({ name: product.name, slug: product.slug, type: product.type, shopId: product.shopId });
  if (!p) return { ok: false, error: "Produit introuvable." };
  const [s] = await db.select({ slug: shop.slug }).from(shop).where(eq(shop.id, p.shopId)).limit(1);
  revalidatePath(productUrl({ slug: p.slug, type: p.type as ProductType }));
  if (s) revalidatePath(`/boutique/${s.slug}`);
  await log(admin.user.email, status === "Archivé" ? "Produit retiré de la vente" : "Produit rétabli en brouillon", p.name);
  done();
  return { ok: true };
}

/** Litiges : valide une commande en attente (l'acheteur reçoit son accès), l'annule, ou renvoie l'e-mail */
export async function adminOrderAction(orderId: string, action: "pay" | "cancel" | "resend"): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return DENIED;
  const o = await orderInfo(orderId);
  if (!o) return { ok: false, error: "Commande introuvable." };
  if (action === "pay") {
    if (o.row.status !== "En attente") return { ok: false, error: "Seule une commande en attente peut être validée." };
    await db.update(orders).set({ status: "Payé", offPlatform: true, paidAt: new Date() }).where(eq(orders.id, orderId));
    await sendEmail({ to: o.row.buyerEmail, ...orderPaidEmail(o.info) });
  } else if (action === "cancel") {
    if (o.row.status !== "En attente") return { ok: false, error: "Seule une commande en attente peut être annulée." };
    await db.update(orders).set({ status: "Annulé" }).where(eq(orders.id, orderId));
  } else if (action === "resend") {
    if (o.row.status === "Annulé") return { ok: false, error: "Cette commande est annulée." };
    await sendEmail({ to: o.row.buyerEmail, ...(o.row.status === "Payé" ? orderPaidEmail(o.info) : orderReceivedEmail(o.info)) });
  } else return { ok: false, error: "Action inconnue." };
  await log(admin.user.email, { pay: "Commande validée (payée)", cancel: "Commande annulée", resend: "E-mail de commande renvoyé" }[action], `${o.info.ref} · ${o.info.product}`);
  done();
  return { ok: true };
}

/** Retraits : marque une demande comme payée (Traité) ou refusée, et prévient le vendeur */
export async function adminSetWithdrawalStatus(id: string, status: "Traité" | "Refusé"): Promise<Result> {
  const admin = await requireAdmin();
  if (!admin) return DENIED;
  if (status !== "Traité" && status !== "Refusé") return { ok: false, error: "Statut inconnu." };
  const [r] = await db
    .select({ w: withdrawal, name: user.name, email: user.email, shopName: shop.name })
    .from(withdrawal).innerJoin(shop, eq(withdrawal.shopId, shop.id)).innerJoin(user, eq(shop.userId, user.id))
    .where(eq(withdrawal.id, id)).limit(1);
  if (!r) return { ok: false, error: "Demande introuvable." };
  if (r.w.status !== "En attente") return { ok: false, error: "Cette demande a déjà été traitée." };
  // Mise à jour conditionnelle : deux administrateurs ne peuvent pas traiter la même demande
  const [updated] = await db.update(withdrawal).set({ status }).where(and(eq(withdrawal.id, id), eq(withdrawal.status, "En attente"))).returning({ id: withdrawal.id });
  if (!updated) return { ok: false, error: "Cette demande vient d'être traitée par un autre administrateur." };
  await sendEmail({ to: r.email, ...withdrawalEmail({ name: r.name, amount: r.w.amount, fee: r.w.fee, method: r.w.method, number: r.w.number, paid: status === "Traité" }) });
  await log(admin.user.email, status === "Traité" ? `Retrait envoyé (${r.w.amount - r.w.fee} FCFA)` : `Retrait refusé (${r.w.amount} FCFA)`, `Boutique ${r.shopName}`);
  done();
  return { ok: true };
}
