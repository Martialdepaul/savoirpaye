// Accès à l'espace d'administration (/admin) : réservé aux adresses listées dans ADMIN_EMAILS
// (séparées par des virgules), vérifiées côté serveur à chaque page et à chaque action.
import { headers } from "next/headers";
import { auth } from "./auth";

export const isAdminEmail = (email?: string | null) => {
  if (!email) return false;
  const list = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return list.includes(email.toLowerCase());
};

/** Session de l'administrateur connecté, ou null (non connecté ou pas administrateur) */
export async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers(), query: { disableCookieCache: true } });
  return session && isAdminEmail(session.user.email) ? session : null;
}
