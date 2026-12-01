import type { PlatformSettings } from "./settings";

// Règles des offres. Les valeurs modifiables (prix, commissions, limites) sont dans les réglages
// de la plateforme (`settings.ts`, page Réglages de l'administration).

export type PlanName = "Starter" | "Pro" | "Business";


export const planOf = (p?: string | null): PlanName => (p === "Pro" || p === "Business" ? p : "Starter");
/** Offre réellement active : un abonnement arrivé à échéance redevient Starter */
export const effectivePlan = (plan?: string | null, until?: Date | string | null): PlanName =>
  until && new Date(until).getTime() < Date.now() ? "Starter" : planOf(plan);

/** Commission (fraction, ex. 0,08) prélevée sur chaque vente encaissée par la plateforme */
export const commissionOf = (plan: string | null | undefined, s: PlatformSettings) => s.commission[planOf(plan)] / 100;

/** Nombre maximum de produits en ligne en même temps (null = illimité) */
export const onlineLimitOf = (plan: PlanName, s: PlatformSettings) => (plan === "Starter" ? s.starterProducts : null);

/** Délai avant qu'une vente encaissée devienne retirable */
export const VALIDATION_HOURS = 48;
/** Montant minimum d'un retrait */
export const MIN_WITHDRAWAL = 5000;

