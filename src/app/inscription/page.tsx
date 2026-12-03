"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import AuthLayout from "@/components/auth/AuthLayout";
import { Divider, Field, FormError, GoogleButton, PasswordInput, PasswordStrength, SubmitButton, googleErrorFromUrl, inputCls, isEmail, isPhone, nextPath, passwordOk } from "@/components/auth/fields";
import { authClient, authErrorMessage, useRedirectIfSignedIn } from "@/lib/auth-client";
import { countries } from "@/components/checkout/CheckoutForm";

type Form = { name: string; email: string; country: string; phone: string; password: string; terms: boolean };
type Errors = Partial<Record<keyof Form, string>>;

const iso: Record<string, string> = { "Sénégal": "SN", "Côte d'Ivoire": "CI", Cameroun: "CM", Mali: "ML", "Bénin": "BJ", "Burkina Faso": "BF", Togo: "TG", Gabon: "GA" };
const offers: Record<string, string> = { starter: "Starter (gratuite)", pro: "Pro", business: "Business" };

export default function SignupPage() {
  const router = useRouter();
  // Lu côté client pour que le formulaire soit rendu dès le HTML initial
  const [offer, setOffer] = useState<string | undefined>();
  // Création du compte d'un admin (depuis l'Espace administration) : e-mail et mot de passe uniquement
  const [adminEntry, setAdminEntry] = useState(false);
  useEffect(() => {
    setAdminEntry(nextPath().startsWith("/admin"));
    setOffer(offers[new URLSearchParams(window.location.search).get("offre") ?? ""]);
    setFormError(googleErrorFromUrl());
  }, []);
  const [formError, setFormError] = useState("");
  // Déjà connecté (ex. clic sur « Créer mon compte » depuis l'accueil) : direction le tableau de bord.
  // Pendant l'envoi du formulaire, c'est submit() qui redirige vers l'onboarding.
  // Un acheteur arrive avec ?suite=/dashboard/mes-formations : il y retourne au lieu de créer une boutique.
  const submitting = useRef(false);
  const afterSignup = () => nextPath("/onboarding");
  useRedirectIfSignedIn(() => (submitting.current ? afterSignup() : nextPath()));
  const [f, setF] = useState<Form>({ name: "", email: "", country: "Sénégal", phone: "", password: "", terms: false });
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);
  const [google, setGoogle] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => { setF({ ...f, [k]: v }); if (errors[k]) setErrors({ ...errors, [k]: undefined }); };
  const dial = countries.find((c) => c.name === f.country)?.dial;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Errors = {};
    if (f.name.trim().length < 3) er.name = "Indiquez votre nom complet.";
    if (!isEmail(f.email)) er.email = "Saisissez une adresse e-mail valide.";
    if (!adminEntry && !isPhone(f.phone)) er.phone = "Saisissez un numéro de téléphone valide.";
    if (!passwordOk(f.password)) er.password = "Le mot de passe ne respecte pas encore toutes les règles.";
    if (!f.terms) er.terms = "Vous devez accepter les conditions pour créer un compte.";
    setErrors(er);
    const first = Object.keys(er)[0];
    if (first) return document.getElementById(first)?.focus();
    setLoading(true);
    setFormError("");
    submitting.current = true;
    const { error } = await authClient.signUp.email({
      name: f.name.trim(),
      email: f.email.trim().toLowerCase(),
      password: f.password,
      // Compte admin : ni téléphone ni pays (pas de ventes ni de retraits)
      ...(adminEntry ? {} : { phone: `${dial ?? ""} ${f.phone.trim()}`.trim(), country: f.country }),
      callbackURL: adminEntry ? "/admin" : "/dashboard",
    });
    if (error) {
      submitting.current = false;
      setLoading(false);
      setFormError(authErrorMessage(error));
      return document.getElementById("signup-error")?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
    router.push(afterSignup());
    router.refresh();
  };

  const withGoogle = async () => {
    setGoogle(true);
    setFormError("");
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: nextPath(),
      newUserCallbackURL: afterSignup(),
      errorCallbackURL: "/inscription",
    });
    if (error) {
      setGoogle(false);
      setFormError(authErrorMessage(error));
    }
  };

  return (
    <AuthLayout
      title={adminEntry ? "Créer votre compte admin" : "Créez votre compte"}
      subtitle={adminEntry ? "Utilisez l'adresse e-mail enregistrée comme admin et choisissez votre mot de passe." : "Gratuit, sans carte bancaire. Votre boutique est prête en 2 minutes."}
      footer={<>Déjà un compte ? <Link href={adminEntry ? "/connexion?suite=/admin" : "/connexion"} className="inline-block py-3 font-semibold text-primary hover:underline">Se connecter</Link></>}
    >
      {offer && (
        <p className="mb-6 inline-flex items-center gap-2 rounded-full bg-gold-light px-3.5 py-2 text-sm font-semibold text-gold-ink">
          <Sparkles size={15} /> Offre {offer} sélectionnée
        </p>
      )}
      {!adminEntry && (
        <>
          <GoogleButton loading={google} disabled={loading} onClick={withGoogle}>S'inscrire avec Google</GoogleButton>
          <p className="mt-2 text-center text-xs text-ink-2">En continuant avec Google, vous acceptez les <Link href="/cgu" className="underline hover:text-ink">CGU</Link> et la <Link href="/confidentialite" className="underline hover:text-ink">politique de confidentialité</Link>.</p>
          <Divider>ou avec votre e-mail</Divider>
        </>
      )}
      <form onSubmit={submit} noValidate className="space-y-5">
        <div id="signup-error"><FormError>{formError}</FormError></div>
        <Field id="name" label="Nom complet" error={errors.name}>
          <input id="name" autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex. : Aminata Diallo"
            aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} className={inputCls(!!errors.name)} />
        </Field>
        <Field id="email" label="Adresse e-mail" error={errors.email}>
          <input id="email" type="email" autoComplete="email" inputMode="email" value={f.email} onChange={(e) => set("email", e.target.value)} placeholder="vous@exemple.com"
            aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} className={inputCls(!!errors.email)} />
        </Field>
        {!adminEntry && <Field id="phone" label="Numéro WhatsApp" error={errors.phone} hint={<p className="mt-1.5 text-xs text-ink-2">Pour recevoir vos notifications de vente et retirer vos gains.</p>}>
          <div className="flex gap-2">
            <label htmlFor="country" className="sr-only">Indicatif du pays</label>
            <select id="country" value={f.country} onChange={(e) => set("country", e.target.value)} aria-label="Pays" className={`${inputCls().replace("w-full", "")} w-32 shrink-0 pl-3 pr-8`}>
              {countries.map((c) => <option key={c.name} value={c.name} aria-label={`${c.name} ${c.dial}`}>{iso[c.name] ?? ""} {c.dial}</option>)}
            </select>
            <input id="phone" type="tel" autoComplete="tel-national" inputMode="tel" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="77 123 45 67"
              aria-label={`Numéro de téléphone (${dial})`} aria-invalid={!!errors.phone} className={`${inputCls(!!errors.phone)} min-w-0`} />
          </div>
        </Field>}
        <Field id="password" label="Mot de passe" error={errors.password}>
          <PasswordInput id="password" autoComplete="new-password" value={f.password} onChange={(e) => set("password", e.target.value)} invalid={!!errors.password} />
          <PasswordStrength value={f.password} />
        </Field>
        <div>
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink-2">
            <input id="terms" type="checkbox" checked={f.terms} onChange={(e) => set("terms", e.target.checked)} aria-invalid={!!errors.terms} className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" />
            <span>J'accepte les <Link href="/cgu" target="_blank" className="font-semibold text-primary hover:underline">conditions d'utilisation</Link> et la <Link href="/confidentialite" target="_blank" className="font-semibold text-primary hover:underline">politique de confidentialité</Link>.</span>
          </label>
          {errors.terms && <p role="alert" className="mt-1.5 text-sm text-danger">{errors.terms}</p>}
        </div>
        <SubmitButton loading={loading} disabled={google}>{loading ? "Création du compte…" : "Créer mon compte"}</SubmitButton>
      </form>
    </AuthLayout>
  );
}
