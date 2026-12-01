import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { product, shop } from "@/lib/db/schema";
import { productUrl, type CatalogProduct } from "@/lib/catalog";
import { articles } from "@/lib/site-data";
import { site } from "@/lib/site-config";

// Régénéré au plus toutes les heures
export const revalidate = 3600;

const PAGES = ["", "/fonctionnalites", "/comment-ca-marche", "/createur-ia", "/tarifs", "/faq", "/ressources", "/a-propos", "/contact", "/inscription", "/connexion", "/cgu", "/confidentialite", "/mentions-legales"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${site.url}${path}`;
  const entries: MetadataRoute.Sitemap = [
    ...PAGES.map((p) => ({ url: url(p), changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...articles.map((a) => ({ url: url(`/ressources/${a.slug}`), changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
  try {
    const rows = await db
      .select({ slug: product.slug, type: product.type, updatedAt: product.updatedAt, shopSlug: shop.slug })
      .from(product).innerJoin(shop, eq(product.shopId, shop.id))
      .where(eq(product.status, "En ligne"));
    const shops = new Set<string>();
    for (const r of rows) {
      entries.push({ url: url(productUrl({ slug: r.slug, type: r.type as CatalogProduct["type"] })), lastModified: r.updatedAt, changeFrequency: "weekly", priority: 0.8 });
      shops.add(r.shopSlug);
    }
    for (const s of shops) entries.push({ url: url(`/boutique/${s}`), changeFrequency: "weekly", priority: 0.6 });
  } catch (e) {
    // Base indisponible : on publie au moins les pages fixes
    console.error("[sitemap] Lecture des produits impossible :", e);
  }
  return entries;
}
