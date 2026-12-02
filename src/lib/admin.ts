// Accès à l'espace d'administration (/admin), vérifié côté serveur à chaque page et à chaque action.
// Deux niveaux :
// - admin principal : adresses de ADMIN_EMAILS (Vercel). Tous les droits, dont l'onglet Équipe
//   (nommer ou retirer des admins) et les Réglages (prix, commissions, quotas).
// - admin : adresse ajoutée par un admin principal (table admin_member). Gère vendeurs, produits,
//   commandes, retraits et journal, sans Équipe ni Réglages.
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { db } from "./db";
import { adminMember } from "./db/schema";

export type AdminRole = "principal" | "admin";

const normalize = (email: string) => email.trim().toLowerCase();

/** Admins principaux, définis dans Vercel (ne peuvent pas être retirés depuis le site) */
export const principalEmails = () => (process.env.ADMIN_EMAILS ?? "").split(",").map(normalize).filter(Boolean);
export const isPrincipalEmail = (email?: string | null) => !!email && principalEmails().includes(normalize(email));

/** Rôle d'une adresse : admin principal, admin nommé, ou null */
export async function adminRole(email?: string | null): Promise<AdminRole | null> {
  if (!email) return null;
  if (isPrincipalEmail(email)) return "principal";
  try {
    const [m] = await db.select({ email: adminMember.email }).from(adminMember).where(eq(adminMember.email, normalize(email))).limit(1);
    return m ? "admin" : null;
  } catch (e) {
    console.error("[admin] Lecture de l'équipe impossible :", e);
    return null;
  }
}

/** Session et rôle de l'administrateur connecté, ou null (non connecté ou pas administrateur) */
export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  if (!session) return null;
  const role = await adminRole(session.user.email);
  return role ? { ...session, role } : null;
}

/** Comme requireAdmin, mais réservé aux admins principaux */
export async function requirePrincipal() {
  const a = await requireAdmin();
  return a?.role === "principal" ? a : null;
}
