import { ShieldAlert } from "lucide-react";

// Page réservée à l'admin principal, ouverte par un admin nommé : on explique au lieu d'une 404 muette
export default function PrincipalOnly({ page, email }: { page: string; email: string }) {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
      <span className="flex size-12 items-center justify-center rounded-full bg-gold-light text-gold-ink"><ShieldAlert size={24} /></span>
      <h1 className="mt-4 font-heading text-2xl font-extrabold">{page} : réservé à l'admin principal</h1>
      <p className="mt-2 text-ink-2">
        Vous êtes connecté avec <strong className="break-all text-ink">{email}</strong>, reconnu comme <strong className="text-ink">admin</strong>, mais pas comme admin principal.
      </p>
      <p className="mt-3 text-sm text-ink-2">
        L'admin principal est l'adresse inscrite dans la variable <code className="rounded bg-page px-1">ADMIN_EMAILS</code> sur Vercel (orthographe exacte, sans guillemets ni espace), suivie d'un redéploiement.
      </p>
    </div>
  );
}
