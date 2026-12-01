"use server";

// Formulaire de contact du site public : transmet le message à l'équipe par e-mail.
import { contactEmail, sendEmail } from "@/lib/email";
import { emails } from "@/lib/site-config";

const SUBJECTS = new Set(["Question générale", "Je suis créateur", "Paiements et retraits", "Partenariat", "Presse"]);
const line = (s: unknown, max: number) => (typeof s === "string" ? s.trim().replace(/\s+/g, " ").slice(0, max) : "");

export async function sendContactMessage(input: { name: string; email: string; phone: string; subject: string; message: string; website?: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  // Champ caché rempli uniquement par les robots : on fait comme si tout allait bien
  if (input.website) return { ok: true };
  const name = line(input.name, 80);
  const email = line(input.email, 120).toLowerCase();
  const phone = line(input.phone, 30);
  const subject = SUBJECTS.has(input.subject) ? input.subject : "Question générale";
  const message = typeof input.message === "string" ? input.message.trim().slice(0, 4000) : "";
  if (name.length < 2) return { ok: false, error: "Indiquez votre nom." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "Adresse e-mail invalide." };
  if (message.length < 10) return { ok: false, error: "Votre message est trop court." };

  // Destinataire : CONTACT_EMAIL, sinon la boîte Gmail d'envoi, sinon l'adresse de contact du site
  const to = process.env.CONTACT_EMAIL?.trim() || process.env.GMAIL_USER?.trim() || emails.contact;
  const sent = await sendEmail({ to, replyTo: email, ...contactEmail({ name, email, phone, subject, message }) });
  return sent ? { ok: true } : { ok: false, error: "L'envoi a échoué. Réessayez ou écrivez-nous sur WhatsApp." };
}
