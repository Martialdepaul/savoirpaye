"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut, MailCheck } from "lucide-react";
import Logo from "@/components/ui/Logo";
import { authClient, authErrorMessage, signOut } from "@/lib/auth-client";

// Écran affiché à un admin dont l'adresse n'est pas encore vérifiée : l'administration reste fermée
// tant qu'il n'a pas cliqué sur le lien reçu par e-mail (protection contre l'usurpation d'adresse).
export default function VerifyAdminEmail({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"send" | "out" | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const resend = async () => {
    setBusy("send");
    setMessage(null);
    const { error } = await authClient.sendVerificationEmail({ email, callbackURL: "/admin" });
    setBusy(null);
    setMessage(error ? { ok: false, text: authErrorMessage(error) } : { ok: true, text: "E-mail envoyé. Pensez à regarder dans les spams." });
  };

  const logout = async () => {
    setBusy("out");
    await signOut().catch(() => null);
    router.push("/connexion?suite=/admin");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-page px-4 py-10">
      <div className="w-full max-w-md rounded-card border border-line bg-white p-6 shadow-soft sm:p-8">
        <Logo />
        <span className="mt-6 flex size-12 items-center justify-center rounded-full bg-mint text-primary"><MailCheck size={24} /></span>
        <h1 className="mt-4 font-heading text-2xl font-extrabold">Vérifiez votre adresse</h1>
        <p className="mt-2 text-ink-2">
          Pour protéger l'administration, votre adresse <strong className="break-all text-ink">{email}</strong> doit être vérifiée.
          Cliquez sur le lien reçu par e-mail : vous arriverez directement dans l'administration.
        </p>
        {message && <p role="status" className={`mt-4 text-sm ${message.ok ? "text-primary" : "text-danger"}`}>{message.text}</p>}
        <div className="mt-6 flex flex-col gap-2">
          <button onClick={resend} disabled={busy !== null} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-primary px-5 font-bold text-white hover:bg-primary-hover disabled:opacity-60">
            {busy === "send" && <Loader2 size={17} className="animate-spin" />} Renvoyer l'e-mail de vérification
          </button>
          <button onClick={logout} disabled={busy !== null} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-btn border border-line px-5 font-semibold text-ink-2 hover:text-ink disabled:opacity-60">
            {busy === "out" ? <Loader2 size={17} className="animate-spin" /> : <LogOut size={17} />} Se déconnecter
          </button>
        </div>
      </div>
    </div>
  );
}
