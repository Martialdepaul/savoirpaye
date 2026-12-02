// Lecture des données de toute la plateforme pour l'espace d'administration (serveur uniquement).
import { and, count, desc, eq, gte, inArray, isNotNull, lte, sql, sum } from "drizzle-orm";
import { db } from "./db";
import { adminLog, adminMember, aiGeneration, orders, product, shop, user, withdrawal } from "./db/schema";
import { orderRef } from "./store";
import { principalEmails } from "./admin";

const LIMIT = 2000; // listes chargées d'un bloc puis paginées dans le navigateur
const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const monthStart = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); };
const num = (v: unknown) => Number(v ?? 0);

export async function adminOverview() {
  const [[users], [users7], [shops], [plans], [online], [ord], [paid], [pendingW], [ai]] = await Promise.all([
    db.select({ n: count() }).from(user),
    db.select({ n: count() }).from(user).where(gte(user.createdAt, daysAgo(7))),
    db.select({ n: count() }).from(shop),
    db.select({
      pro: sql<number>`count(*) filter (where ${shop.plan} = 'Pro' and (${shop.planUntil} is null or ${shop.planUntil} > now()))`,
      business: sql<number>`count(*) filter (where ${shop.plan} = 'Business' and (${shop.planUntil} is null or ${shop.planUntil} > now()))`,
      expiring: sql<number>`count(*) filter (where ${shop.plan} <> 'Starter' and ${shop.planUntil} between now() and now() + interval '7 days')`,
    }).from(shop),
    db.select({ n: count() }).from(product).where(eq(product.status, "En ligne")),
    db.select({ n: count(), pending: sql<number>`count(*) filter (where ${orders.status} = 'En attente')` }).from(orders),
    db.select({ n: count(), total: sum(orders.amount), commission: sum(orders.commission), month: sql<number>`coalesce(sum(${orders.amount}) filter (where ${orders.paidAt} >= ${monthStart()}), 0)` }).from(orders).where(eq(orders.status, "Payé")),
    db.select({ n: count(), total: sum(withdrawal.amount) }).from(withdrawal).where(eq(withdrawal.status, "En attente")),
    db.select({ n: count() }).from(aiGeneration).where(gte(aiGeneration.createdAt, monthStart())),
  ]);
  return {
    users: users.n, users7: users7.n, shops: shops.n, pro: num(plans.pro), business: num(plans.business), expiring: num(plans.expiring),
    online: online.n, orders: ord.n, ordersPending: num(ord.pending),
    paidOrders: paid.n, revenue: num(paid.total), commission: num(paid.commission), revenueMonth: num(paid.month),
    withdrawalsPending: pendingW.n, withdrawalsPendingAmount: num(pendingW.total), aiMonth: ai.n,
  };
}

export async function adminSellers() {
  const rows = await db
    .select({
      id: user.id, name: user.name, email: user.email, phone: user.phone, verified: user.emailVerified, createdAt: user.createdAt,
      banned: user.banned, banReason: user.banReason,
      shopId: shop.id, shopName: shop.name, shopSlug: shop.slug, plan: shop.plan, planUntil: shop.planUntil,
      products: sql<number>`(select count(*) from ${product} where ${product.shopId} = ${shop.id})`,
      sales: sql<number>`(select coalesce(sum(${orders.amount}), 0) from ${orders} where ${orders.shopId} = ${shop.id} and ${orders.status} = 'Payé')`,
    })
    .from(user).leftJoin(shop, eq(shop.userId, user.id))
    .orderBy(desc(user.createdAt)).limit(LIMIT);
  return rows.map((r) => {
    const expired = !!r.planUntil && r.planUntil.getTime() < Date.now();
    return {
      ...r, products: num(r.products), sales: num(r.sales), createdAt: r.createdAt.toISOString(),
      // Offre réellement active (un abonnement échu redevient Starter)
      plan: r.shopId ? (expired ? "Starter" : r.plan ?? "Starter") : null,
      planUntil: r.planUntil && !expired ? r.planUntil.toISOString() : null,
      expiredPlan: expired ? r.plan : null,
    };
  });
}
export type AdminSeller = Awaited<ReturnType<typeof adminSellers>>[number];

export async function adminProducts() {
  const rows = await db
    .select({
      id: product.id, name: product.name, slug: product.slug, type: product.type, status: product.status, price: product.price, createdAt: product.createdAt,
      shopName: shop.name, shopSlug: shop.slug, sellerEmail: user.email,
      sales: sql<number>`(select count(*) from ${orders} where ${orders.productId} = ${product.id} and ${orders.status} = 'Payé')`,
    })
    .from(product).innerJoin(shop, eq(product.shopId, shop.id)).innerJoin(user, eq(shop.userId, user.id))
    .orderBy(desc(product.createdAt)).limit(LIMIT);
  return rows.map((r) => ({ ...r, sales: num(r.sales), createdAt: r.createdAt.toISOString() }));
}
export type AdminProduct = Awaited<ReturnType<typeof adminProducts>>[number];

export async function adminOrders() {
  const rows = await db
    .select({ o: orders, shopName: shop.name })
    .from(orders).innerJoin(shop, eq(orders.shopId, shop.id))
    .orderBy(desc(orders.createdAt)).limit(LIMIT);
  return rows.map(({ o, shopName }) => ({
    id: o.id, ref: orderRef(o.number), product: o.productName, amount: o.amount, commission: o.commission, status: o.status, method: o.method,
    offPlatform: o.offPlatform, buyerName: o.buyerName, buyerEmail: o.buyerEmail, buyerPhone: o.buyerPhone, shopName, createdAt: o.createdAt.toISOString(),
  }));
}
export type AdminOrder = Awaited<ReturnType<typeof adminOrders>>[number];

export async function adminWithdrawals() {
  const rows = await db
    .select({ w: withdrawal, shopName: shop.name, sellerName: user.name, sellerEmail: user.email })
    .from(withdrawal).innerJoin(shop, eq(withdrawal.shopId, shop.id)).innerJoin(user, eq(shop.userId, user.id))
    .orderBy(desc(withdrawal.createdAt)).limit(LIMIT);
  return rows.map(({ w, ...r }) => ({ id: w.id, amount: w.amount, fee: w.fee, method: w.method, number: w.number, status: w.status, createdAt: w.createdAt.toISOString(), ...r }));
}
export type AdminWithdrawal = Awaited<ReturnType<typeof adminWithdrawals>>[number];

/** Abonnements payants qui arrivent à échéance dans les `days` prochains jours */
export async function adminExpiring(days = 7) {
  return db.select({ shopName: shop.name, plan: shop.plan, planUntil: shop.planUntil, email: user.email, phone: user.phone })
    .from(shop).innerJoin(user, eq(shop.userId, user.id))
    .where(and(isNotNull(shop.planUntil), gte(shop.planUntil, new Date()), lte(shop.planUntil, new Date(Date.now() + days * 86_400_000))))
    .orderBy(shop.planUntil).limit(50);
}

export async function adminJournal() {
  const rows = await db.select().from(adminLog).orderBy(desc(adminLog.createdAt)).limit(LIMIT);
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}
export type AdminLogRow = Awaited<ReturnType<typeof adminJournal>>[number];

/** Évolution sur les 12 derniers mois : inscriptions, commandes et ventes payées */
export async function adminGrowth() {
  const start = new Date();
  start.setDate(1); start.setHours(0, 0, 0, 0); start.setMonth(start.getMonth() - 11);
  const month = (col: unknown) => sql<string>`to_char(date_trunc('month', ${col}), 'YYYY-MM')`;
  const [signups, ords, paid] = await Promise.all([
    db.select({ m: month(user.createdAt), n: count() }).from(user).where(gte(user.createdAt, start)).groupBy(sql`1`),
    db.select({ m: month(orders.createdAt), n: count() }).from(orders).where(gte(orders.createdAt, start)).groupBy(sql`1`),
    db.select({ m: month(orders.paidAt), total: sum(orders.amount) }).from(orders).where(and(eq(orders.status, "Payé"), gte(orders.paidAt, start))).groupBy(sql`1`),
  ]);
  const by = <T extends { m: string }>(rows: T[]) => new Map(rows.map((r) => [r.m, r]));
  const [s, o, p] = [by(signups), by(ords), by(paid)];
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return {
      key,
      label: d.toLocaleDateString("fr-FR", { month: "short", year: "2-digit" }).replace(".", ""),
      signups: s.get(key)?.n ?? 0,
      orders: o.get(key)?.n ?? 0,
      revenue: num(p.get(key)?.total),
    };
  });
}
export type GrowthPoint = Awaited<ReturnType<typeof adminGrowth>>[number];

/** Équipe d'administration : admins principaux (Vercel) et admins nommés, avec leur compte s'il existe */
export async function adminTeam() {
  const members = await db.select().from(adminMember).orderBy(adminMember.createdAt);
  const emails = [...principalEmails(), ...members.map((m) => m.email)];
  const users = emails.length ? await db.select({ email: user.email, name: user.name }).from(user).where(inArray(user.email, emails)) : [];
  const nameOf = (e: string) => users.find((u) => u.email.toLowerCase() === e)?.name ?? null;
  return [
    ...principalEmails().map((email) => ({ email, name: nameOf(email), role: "principal" as const, addedBy: null, createdAt: null })),
    ...members.map((m) => ({ email: m.email, name: nameOf(m.email), role: "admin" as const, addedBy: m.addedBy, createdAt: m.createdAt.toISOString() })),
  ];
}
export type TeamMember = Awaited<ReturnType<typeof adminTeam>>[number];
