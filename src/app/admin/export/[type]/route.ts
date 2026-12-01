// Export CSV (ouvrable dans Excel) des listes de l'administration : /admin/export/vendeurs, produits, commandes, retraits
import { requireAdmin } from "@/lib/admin";
import { adminOrders, adminProducts, adminSellers, adminWithdrawals } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

type Cell = string | number | boolean | null | undefined;
const cell = (v: Cell) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Point-virgule (Excel en français), guillemets doublés, formules neutralisées (=, +, -, @)
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[";\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};
const csv = (head: string[], rows: Cell[][]) => "﻿" + [head, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
const day = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export async function GET(_req: Request, { params }: { params: Promise<{ type: string }> }) {
  if (!(await requireAdmin())) return new Response("Introuvable", { status: 404 });
  const { type } = await params;
  let body: string;
  if (type === "vendeurs") {
    const r = await adminSellers();
    body = csv(["Nom", "E-mail", "Téléphone", "Inscription", "Boutique", "Offre", "Fin d'abonnement", "Produits", "Ventes payées (FCFA)", "Suspendu"],
      r.map((x) => [x.name, x.email, x.phone, day(x.createdAt), x.shopName, x.plan, day(x.planUntil), x.products, x.sales, x.banned ? "oui" : "non"]));
  } else if (type === "produits") {
    const r = await adminProducts();
    body = csv(["Produit", "Type", "Statut", "Prix (FCFA)", "Ventes", "Boutique", "Vendeur", "Création"],
      r.map((x) => [x.name, x.type, x.status, x.price, x.sales, x.shopName, x.sellerEmail, day(x.createdAt)]));
  } else if (type === "commandes") {
    const r = await adminOrders();
    body = csv(["Référence", "Date", "Statut", "Produit", "Boutique", "Montant (FCFA)", "Commission (FCFA)", "Paiement", "Encaissé par", "Client", "E-mail", "Téléphone"],
      r.map((x) => [x.ref, day(x.createdAt), x.status, x.product, x.shopName, x.amount, x.commission, x.method, x.offPlatform ? "Vendeur" : "Savoirpay", x.buyerName, x.buyerEmail, x.buyerPhone]));
  } else if (type === "retraits") {
    const r = await adminWithdrawals();
    body = csv(["Date", "Statut", "Boutique", "Vendeur", "E-mail", "Opérateur", "Numéro", "Montant (FCFA)", "Frais (FCFA)", "À envoyer (FCFA)"],
      r.map((x) => [day(x.createdAt), x.status, x.shopName, x.sellerName, x.sellerEmail, x.method, x.number, x.amount, x.fee, x.amount - x.fee]));
  } else return new Response("Introuvable", { status: 404 });

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="savoirpay-${type}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
