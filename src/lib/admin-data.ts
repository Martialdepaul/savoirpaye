// Lecture des données de toute la plateforme pour l'espace d'administration (serveur uniquement).
import { count, desc, eq, gte, sql, sum } from "drizzle-orm";
import { db } from "./db";
import { aiGeneration, orders, product, shop, user, withdrawal } from "./db/schema";
import { orderRef } from "./store";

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
      pro: sql<number>`count(*) filter (where ${shop.plan} = 'Pro')`,
      business: sql<number>`count(*) filter (where ${shop.plan} = 'Business')`,
    }).from(shop),
    db.select({ n: count() }).from(product).where(eq(product.status, "En ligne")),
    db.select({ n: count(), pending: sql<number>`count(*) filter (where ${orders.status} = 'En attente')` }).from(orders),
    db.select({ n: count(), total: sum(orders.amount), commission: sum(orders.commission), month: sql<number>`coalesce(sum(${orders.amount}) filter (where ${orders.paidAt} >= ${monthStart()}), 0)` }).from(orders).where(eq(orders.status, "Payé")),
    db.select({ n: count(), total: sum(withdrawal.amount) }).from(withdrawal).where(eq(withdrawal.status, "En attente")),
    db.select({ n: count() }).from(aiGeneration).where(gte(aiGeneration.createdAt, monthStart())),
  ]);
  return {
    users: users.n, users7: users7.n, shops: shops.n, pro: num(plans.pro), business: num(plans.business),
    online: online.n, orders: ord.n, ordersPending: num(ord.pending),
    paidOrders: paid.n, revenue: num(paid.total), commission: num(paid.commission), revenueMonth: num(paid.month),
    withdrawalsPending: pendingW.n, withdrawalsPendingAmount: num(pendingW.total), aiMonth: ai.n,
  };
}

export async function adminSellers() {
  const rows = await db
    .select({
      id: user.id, name: user.name, email: user.email, phone: user.phone, verified: user.emailVerified, createdAt: user.createdAt,
      shopId: shop.id, shopName: shop.name, shopSlug: shop.slug, plan: shop.plan,
      products: sql<number>`(select count(*) from ${product} where ${product.shopId} = ${shop.id})`,
      sales: sql<number>`(select coalesce(sum(${orders.amount}), 0) from ${orders} where ${orders.shopId} = ${shop.id} and ${orders.status} = 'Payé')`,
    })
    .from(user).leftJoin(shop, eq(shop.userId, user.id))
    .orderBy(desc(user.createdAt)).limit(LIMIT);
  return rows.map((r) => ({ ...r, products: num(r.products), sales: num(r.sales), createdAt: r.createdAt.toISOString() }));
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
