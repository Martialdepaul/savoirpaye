// Réglages de la plateforme modifiables depuis l'administration (prix, commissions, limites des offres).
// Ce fichier ne contient que les types, les valeurs par défaut et les textes dérivés :
// il est utilisable côté serveur et navigateur. Lecture en base : `getSettings()` de `settings-server.ts`.
import type { PlanName } from "./plans";

export type PlatformSettings = {
  /** Prix mensuel des offres payantes, en FCFA */
  prices: { Pro: number; Business: number };
  /** Commission Savoirpay par vente encaissée, en pourcentage */
  commission: Record<PlanName, number>;
  /** Nombre maximum de produits en ligne en même temps pour l'offre Starter */
  starterProducts: number;
  /** Formations générées par le Créateur IA chaque mois (UNLIMITED_AI ou plus = illimité) */
  ai: Record<PlanName, number>;
};

/** À partir de ce quota, le Créateur IA est présenté comme « illimité » */
export const UNLIMITED_AI = 1000;

export const DEFAULT_SETTINGS: PlatformSettings = {
  prices: { Pro: 9900, Business: 24900 },
  commission: { Starter: 8, Pro: 3, Business: 0 },
  starterProducts: 1,
  ai: { Starter: 3, Pro: 20, Business: UNLIMITED_AI },
};

const int = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
};
const pct = (v: unknown, fallback: number) => {
  const n = Math.round(Number(v) * 10) / 10;
  return Number.isFinite(n) && n >= 0 && n <= 50 ? n : fallback;
};

/** Valide et complète des réglages (valeurs manquantes ou hors limites → valeur par défaut) */
export function normalizeSettings(raw: unknown): PlatformSettings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof PlatformSettings, Record<string, unknown> | number>>;
  const o = (k: keyof PlatformSettings) => (r[k] && typeof r[k] === "object" ? (r[k] as Record<string, unknown>) : {});
  const d = DEFAULT_SETTINGS;
  return {
    prices: { Pro: int(o("prices").Pro, 0, 10_000_000, d.prices.Pro), Business: int(o("prices").Business, 0, 10_000_000, d.prices.Business) },
    commission: { Starter: pct(o("commission").Starter, d.commission.Starter), Pro: pct(o("commission").Pro, d.commission.Pro), Business: pct(o("commission").Business, d.commission.Business) },
    starterProducts: int(r.starterProducts, 1, 1000, d.starterProducts),
    ai: { Starter: int(o("ai").Starter, 0, 100_000, d.ai.Starter), Pro: int(o("ai").Pro, 0, 100_000, d.ai.Pro), Business: int(o("ai").Business, 0, 100_000, d.ai.Business) },
  };
}

const money = (n: number) => `${n.toLocaleString("fr-FR").replace(/ | /g, " ")} FCFA`;
const pctText = (n: number) => `${String(n).replace(".", ",")} %`;
export const aiText = (n: number) => (n >= UNLIMITED_AI ? "Illimité" : n === 0 ? "Non inclus" : `${n} / mois`);
const productsText = (n: number) => (n === 1 ? "1 cours ou produit numérique" : `${n} cours ou produits numériques`);

/** Offres affichées sur le site et dans le tableau de bord, à partir des réglages */
export function plansFor(s: PlatformSettings) {
  const ai = (plan: PlanName) => (s.ai[plan] >= UNLIMITED_AI ? "Créateur IA illimité" : s.ai[plan] > 0 ? `Créateur IA : ${s.ai[plan]} formation${s.ai[plan] > 1 ? "s" : ""} par mois` : null);
  const commission = (plan: PlanName) => (s.commission[plan] === 0 ? "Aucune commission sur les ventes" : `Commission de ${pctText(s.commission[plan])} par vente`);
  return [
    {
      name: "Starter" as PlanName, price: money(0), tagline: "Pour lancer votre premier produit.", featured: false, cta: "Commencer gratuitement",
      features: [productsText(s.starterProducts), "Paiements Mobile Money et carte", "Page de vente personnalisable", ai("Starter"), commission("Starter")].filter(Boolean) as string[],
    },
    {
      name: "Pro" as PlanName, price: money(s.prices.Pro), tagline: "Pour les créateurs qui développent leur audience.", featured: true, cta: "Choisir Pro",
      features: ["Cours et produits illimités", ai("Pro"), commission("Pro"), "Page de vente personnalisable", "Assistance par e-mail et chat"].filter(Boolean) as string[],
    },
    {
      name: "Business" as PlanName, price: money(s.prices.Business), tagline: "Pour les écoles et les équipes de formation.", featured: false, cta: "Choisir Business",
      features: ["Tout le plan Pro", ai("Business"), commission("Business"), "Assistance dédiée sur WhatsApp"].filter(Boolean) as string[],
    },
  ];
}
export type Plan = ReturnType<typeof plansFor>[number];

/** Tableau comparatif de la page Tarifs */
export function comparisonFor(s: PlatformSettings): { label: string; values: [string | boolean, string | boolean, string | boolean] }[] {
  return [
    { label: "Produits et formations en ligne", values: [String(s.starterProducts), "Illimités", "Illimités"] },
    { label: "Commission par vente", values: [pctText(s.commission.Starter), pctText(s.commission.Pro), pctText(s.commission.Business)] },
    { label: "Paiements Mobile Money et carte", values: [true, true, true] },
    { label: "Page de vente personnalisable", values: [true, true, true] },
    { label: "Créateur IA", values: [s.ai.Starter ? aiText(s.ai.Starter) : false, s.ai.Pro ? aiText(s.ai.Pro) : false, s.ai.Business ? aiText(s.ai.Business) : false] },
    { label: "Frais de retrait Mobile Money", values: ["1 à 1,5 %", "1 à 1,5 %", "1 à 1,5 %"] },
    { label: "Assistance", values: ["E-mail", "E-mail et chat", "WhatsApp dédié"] },
  ];
}
