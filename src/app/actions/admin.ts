"use server";

// Actions de l'espace d'administration : chaque appel revérifie que l'utilisateur est administrateur.
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { product, shop, user, withdrawal } from "@/lib/db/schema";
import { requireAdmin } from "@/lib/admin";
import { productUrl, type ProductType } from "@/lib/catalog";
import { sendEmail, withdrawalEmail } from "@/lib/email";

type Result = { ok: true } | { ok: false; error: string };
const DENIED: Result = { ok: false, error: "Accès réservé aux administrateurs." };
const PLANS = new Set(["Starter", "Pro", "Business"]);

/** Change l'offre d'une boutique (abonnement réglé hors plateforme) */
export async function adminSetPlan(shopId: string, plan: string): Promise<Result> {
  if (!(await requireAdmin())) return DENIED;
  if (!PLANS.has(plan)) return { ok: false, error: "Offre inconnue." };
  const [s] = await db.update(shop).set({ plan }).where(eq(shop.id, shopId)).returning({ id: shop.id });
  if (!s) return { ok: false, error: "Boutique introuvable." };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Modération : retire un produit de la vente (Archivé) ou le remet en brouillon */
export async function adminSetProductStatus(productId: string, status: "Archivé" | "Brouillon"): Promise<Result> {
  if (!(await requireAdmin())) return DENIED;
  if (status !== "Archivé" && status !== "Brouillon") return { ok: false, error: "Statut inconnu." };
  const [p] = await db.update(product).set({ status }).where(eq(product.id, productId)).returning({ slug: product.slug, type: product.type, shopId: product.shopId });
  if (!p) return { ok: false, error: "Produit introuvable." };
  const [s] = await db.select({ slug: shop.slug }).from(shop).where(eq(shop.id, p.shopId)).limit(1);
  revalidatePath(productUrl({ slug: p.slug, type: p.type as ProductType }));
  if (s) revalidatePath(`/boutique/${s.slug}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Retraits : marque une demande comme payée (Traité) ou refusée, et prévient le vendeur */
export async function adminSetWithdrawalStatus(id: string, status: "Traité" | "Refusé"): Promise<Result> {
  if (!(await requireAdmin())) return DENIED;
  if (status !== "Traité" && status !== "Refusé") return { ok: false, error: "Statut inconnu." };
  const [r] = await db
    .select({ w: withdrawal, name: user.name, email: user.email })
    .from(withdrawal).innerJoin(shop, eq(withdrawal.shopId, shop.id)).innerJoin(user, eq(shop.userId, user.id))
    .where(eq(withdrawal.id, id)).limit(1);
  if (!r) return { ok: false, error: "Demande introuvable." };
  if (r.w.status !== "En attente") return { ok: false, error: "Cette demande a déjà été traitée." };
  await db.update(withdrawal).set({ status }).where(eq(withdrawal.id, id));
  await sendEmail({ to: r.email, ...withdrawalEmail({ name: r.name, amount: r.w.amount, fee: r.w.fee, method: r.w.method, number: r.w.number, paid: status === "Traité" }) });
  revalidatePath("/admin", "layout");
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}
