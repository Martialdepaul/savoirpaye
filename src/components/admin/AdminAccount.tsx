"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { PasswordInput, PasswordStrength, passwordOk } from "@/components/auth/fields";
import { authClient, authErrorMessage, signOut } from "@/lib/auth-client";
import { useToast } from "@/components/ui/Toast";

const label = "mb-1.5 block text-sm font-semibold text-ink";
const primaryBtn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-btn bg-primary px-5 font-bold text-white hover:bg-primary-hover disabled:opacity-60";

// Compte de l'admin connecté : identité, mot de passe et déconnexion, sans passer par l'espace vendeur
export default function AdminAccount({ name, email, role }: { name: string; email: string; role: "principal" | "admin" }) {
  const router = useRouter();
  const [toast, notify] = useToast();
  const [hasPassword, setHasPassword] = useState<boolean | null>(null);
  const [pwd, setPwd] = useState({ current: "", next: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"pwd" | "reset" | "out" | null>(null);

  useEffect(() => {
    authClient.listAccounts().then(({ data }) => setHasPassword((data ?? []).some((a: { providerId: string }) => a.providerId === "credential")));
  }, []);

  const change = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pwd.current) return setError("Saisissez votre mot de passe actuel.");
    if (!passwordOk(pwd.next)) return setError("Le nouveau mot de passe ne respecte pas encore toutes les règles.");
    if (pwd.next !== pwd.confirm) return setError("Les deux mots de passe ne sont pas identiques.");
    setBusy("pwd");
    setError("");
    const { error } = await authClient.changePassword({ currentPassword: pwd.current, newPassword: pwd.next, revokeOtherSessions: true });
    setBusy(null);
    if (error) return setError(error.code === "INVALID_PASSWORD" ? "Mot de passe actuel incorrect." : authErrorMessage(error));
    setPwd({ current: "", next: "", confirm: "" });
    notify("Mot de passe mis à jour. Vos autres appareils ont été déconnectés.");
  };

  // Compte sans mot de passe (créé avec Google) : lien par e-mail pour en définir un
  const sendReset = async () => {
    setBusy("reset");
    setError("");
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reinitialiser-mot-de-passe" });
    setBusy(null);
    if (error) return setError(authErrorMessage(error));
    notify("E-mail envoyé : suivez le lien pour choisir votre mot de passe.");
  };

  const logout = async () => {
    setBusy("out");
    await signOut().catch(() => null);
    router.push("/connexion?suite=/admin");
    router.refresh();
  };

  return (
    <div className="space-y-5">
      <section className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-6">
        <h2 className="font-heading text-lg font-bold">Identité</h2>
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div><dt className="text-ink-2">Nom</dt><dd className="font-semibold">{name}</dd></div>
          <div className="min-w-0"><dt className="text-ink-2">Adresse e-mail</dt><dd className="break-all font-semibold">{email}</dd></div>
          <div><dt className="text-ink-2">Rôle</dt><dd className="font-semibold">{role === "principal" ? "Admin principal" : "Admin"}</dd></div>
        </dl>
      </section>

      <section className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-6">
        <h2 className="font-heading text-lg font-bold">Mot de passe</h2>
        {hasPassword === null ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-ink-2"><Loader2 size={16} className="animate-spin" /> Chargement…</p>
        ) : hasPassword ? (
          <form onSubmit={change} className="mt-4 max-w-md space-y-4">
            <div>
              <label htmlFor="pwd-current" className={label}>Mot de passe actuel</label>
              <PasswordInput id="pwd-current" autoComplete="current-password" value={pwd.current} onChange={(e) => setPwd({ ...pwd, current: e.target.value })} />
            </div>
            <div>
              <label htmlFor="pwd-new" className={label}>Nouveau mot de passe</label>
              <PasswordInput id="pwd-new" autoComplete="new-password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} />
              <PasswordStrength value={pwd.next} />
            </div>
            <div>
              <label htmlFor="pwd-confirm" className={label}>Confirmer le nouveau mot de passe</label>
              <PasswordInput id="pwd-confirm" autoComplete="new-password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} />
            </div>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button type="submit" disabled={busy === "pwd"} className={primaryBtn}>{busy === "pwd" && <Loader2 size={16} className="animate-spin" />} Mettre à jour</button>
          </form>
        ) : (
          <div className="mt-3 max-w-md space-y-3">
            <p className="text-sm text-ink-2">Votre compte n'a pas encore de mot de passe. Recevez un lien par e-mail pour en choisir un.</p>
            {error && <p role="alert" className="text-sm text-danger">{error}</p>}
            <button onClick={sendReset} disabled={busy === "reset"} className={primaryBtn}>{busy === "reset" && <Loader2 size={16} className="animate-spin" />} Créer un mot de passe</button>
          </div>
        )}
        <p className="mt-4 text-sm text-ink-2">Mot de passe oublié ? Sur la page de connexion de l'administration, utilisez « Mot de passe oublié ? ».</p>
      </section>

      <section className="rounded-card border border-line bg-white p-4 shadow-soft sm:p-6">
        <h2 className="font-heading text-lg font-bold">Session</h2>
        <button onClick={logout} disabled={busy === "out"} className="mt-3 inline-flex min-h-12 items-center justify-center gap-2 rounded-btn border border-line px-5 font-semibold text-danger hover:bg-[#FCEDED] disabled:opacity-60">
          {busy === "out" ? <Loader2 size={17} className="animate-spin" /> : <LogOut size={17} />} Se déconnecter
        </button>
      </section>
      {toast}
    </div>
  );
}
