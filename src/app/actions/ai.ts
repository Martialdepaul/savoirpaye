"use server";

// Créateur IA : génère une formation complète (plan, leçons, page de vente) enregistrée en brouillon.
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { aiGeneration, shop } from "@/lib/db/schema";
import { getSession } from "@/lib/account";
import { askJSON } from "@/lib/ai";
import { slugify, type CatalogModule } from "@/lib/catalog";
import { effectivePlan } from "@/lib/plans";
import { getSettings } from "@/lib/settings-server";
import { saveProduct } from "./products";

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export type CourseRequest = { topic: string; audience: string; level: string; modules: number; price: number };

const LEVELS = new Set(["Débutant", "Intermédiaire", "Avancé"]);
const line = (s: unknown, max: number) => (typeof s === "string" ? s.trim().replace(/\s+/g, " ").slice(0, max) : "");
const para = (s: unknown, max: number) => (typeof s === "string" ? s.replace(/\r/g, "").replace(/[*#`]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max) : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); };

async function context() {
  const session = await getSession();
  if (!session) return null;
  const [s] = await db.select({ plan: shop.plan, planUntil: shop.planUntil }).from(shop).where(eq(shop.userId, session.user.id)).limit(1);
  if (!s) return null;
  const plan = effectivePlan(s.plan, s.planUntil);
  const [{ n }] = await db.select({ n: count() }).from(aiGeneration).where(and(eq(aiGeneration.userId, session.user.id), gte(aiGeneration.createdAt, monthStart())));
  return { userId: session.user.id, plan, used: n, limit: (await getSettings()).ai[plan] };
}

/** Générations utilisées et restantes ce mois-ci */
export async function aiQuota(): Promise<{ plan: string; used: number; limit: number } | null> {
  const c = await context();
  return c && { plan: c.plan, used: c.used, limit: c.limit };
}

const SYSTEM = `Tu es un concepteur pédagogique expert qui aide des créateurs d'Afrique francophone à vendre leurs formations en ligne.
Tu écris en français clair, chaleureux et concret, avec des exemples adaptés au contexte africain (FCFA, Mobile Money, WhatsApp, commerce local) quand c'est pertinent.
Tu réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, sans Markdown (pas d'astérisques, pas de #).`;

function prompt(r: CourseRequest) {
  return `Crée une formation en ligne complète.
Sujet : ${r.topic}
Public visé : ${r.audience || "grand public"}
Niveau : ${r.level}
Nombre de modules : ${r.modules} (3 leçons par module)

Format JSON attendu :
{
  "title": "titre accrocheur de 30 à 70 caractères",
  "subtitle": "promesse en une phrase (max 140 caractères)",
  "description": "description de vente de 120 à 200 mots, en 2 ou 3 paragraphes séparés par une ligne vide : problème du public, ce que la formation apporte, pour qui elle est faite",
  "goals": ["4 à 6 bénéfices concrets que l'élève saura faire à la fin, phrases courtes"],
  "modules": [
    {
      "title": "titre du module",
      "lessons": [
        { "title": "titre de la leçon", "minutes": 8, "content": "texte de la leçon de 180 à 260 mots, en paragraphes séparés par une ligne vide, avec une explication, un exemple concret et une action à faire" }
      ]
    }
  ]
}`;
}

/** Génère la formation et l'enregistre en brouillon ; renvoie l'id du produit à relire dans l'éditeur */
export async function generateCourse(input: CourseRequest): Promise<Result<{ id: string }>> {
  const c = await context();
  if (!c) return { ok: false, error: "Votre session a expiré ou votre boutique n'est pas configurée." };
  if (c.used >= c.limit) return { ok: false, error: `Vous avez utilisé vos ${c.limit} générations du mois (offre ${c.plan}). Passez à l'offre supérieure ou revenez le mois prochain.` };

  const req: CourseRequest = {
    topic: line(input.topic, 200),
    audience: line(input.audience, 150),
    level: LEVELS.has(input.level) ? input.level : "Débutant",
    modules: Math.min(5, Math.max(2, Math.round(Number(input.modules) || 3))),
    price: Math.max(0, Math.round(Number(input.price) || 0)),
  };
  if (req.topic.length < 5) return { ok: false, error: "Décrivez le sujet de votre formation en quelques mots." };
  if (req.price > 0 && req.price < 500) return { ok: false, error: "Le prix minimum est de 500 FCFA (ou 0 pour une formation gratuite)." };

  const ai = await askJSON(SYSTEM, prompt(req));
  if (!ai.ok) return ai;
  const d = obj(ai.data);

  const modules: CatalogModule[] = arr(d.modules).slice(0, 6).map((m) => {
    const mod = obj(m);
    return {
      id: crypto.randomUUID(),
      title: line(mod.title, 120),
      lessons: arr(mod.lessons).slice(0, 6).map((l) => {
        const les = obj(l);
        const minutes = Math.min(60, Math.max(2, Math.round(Number(les.minutes) || 8)));
        return { id: crypto.randomUUID(), title: line(les.title, 160), duration: `${minutes} min`, kind: "Texte" as const, preview: false, url: "", content: para(les.content, 20_000) };
      }).filter((l) => l.title && l.content),
    };
  }).filter((m) => m.title && m.lessons.length);
  if (modules[0]?.lessons[0]) modules[0].lessons[0].preview = true;

  let name = line(d.title, 90);
  if (name.length < 5) name = req.topic.slice(0, 90);
  if (!modules.length) return { ok: false, error: "L'IA n'a pas produit de leçons exploitables. Réessayez en précisant votre sujet." };

  const saved = await saveProduct({
    type: "Formation",
    name,
    slug: `${slugify(name).slice(0, 60).replace(/-$/, "")}-${crypto.randomUUID().slice(0, 4)}`,
    subtitle: line(d.subtitle, 160),
    description: para(d.description, 10_000),
    cover: "",
    price: req.price,
    comparePrice: null,
    goals: arr(d.goals).map((g) => line(g, 160)).filter(Boolean).slice(0, 6),
    modules,
    files: [],
    coaching: null,
    status: "Brouillon",
  });
  if (!saved.ok) return saved;

  await db.insert(aiGeneration).values({ id: crypto.randomUUID(), userId: c.userId, topic: req.topic });
  return { ok: true, id: saved.id };
}
