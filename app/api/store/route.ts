import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { readDatabase, resetDatabase, updateDatabase } from "@/lib/database";
import type { PaymentMethod, Product, SaleItem } from "@/lib/types";

type StoreAction =
  | "createSale"
  | "saveProduct"
  | "toggleProduct"
  | "adjustStock"
  | "payDebt"
  | "cancelSale"
  | "deleteProduct"
  | "reset";

interface RequestBody {
  action?: StoreAction;
  id?: string;
  reason?: string;
  quantity?: number;
  method?: Exclude<PaymentMethod, "Fiado">;
  product?: Partial<Product> & Pick<Product, "name" | "price" | "stock">;
  sale?: {
    customerName: string;
    phone: string;
    team: string;
    paymentMethod: PaymentMethod;
    items: SaleItem[];
  };
}

const adminActions: StoreAction[] = [
  "saveProduct",
  "toggleProduct",
  "adjustStock",
  "payDebt",
  "cancelSale",
  "deleteProduct",
  "reset",
];

function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return error("Não autenticado", 401);
  const database = await readDatabase();
  return NextResponse.json({
    products: database.products,
    customers: database.customers,
    sales:
      user.role === "admin"
        ? database.sales
        : database.sales.filter((sale) => sale.seller === user.name),
    debts: user.role === "admin" ? database.debts : [],
    seller: user.name,
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return error("Não autenticado", 401);
  const body = (await request.json().catch(() => null)) as RequestBody | null;
  if (!body?.action) return error("Ação inválida");
  if (adminActions.includes(body.action) && user.role !== "admin")
    return error("Sem permissão", 403);

  try {
    if (body.action === "reset") {
      await resetDatabase();
      return NextResponse.json({ ok: true });
    }

    const result = await updateDatabase((database) => {
      const now = new Date().toISOString();

      if (body.action === "createSale") {
        const input = body.sale;
        if (
          !input?.customerName?.trim() ||
          !input.phone?.trim() ||
          !input.team?.trim() ||
          !input.items?.length
        )
          throw new Error("Preencha cliente, equipe e produtos");

        const items = input.items.map((requested) => {
          const product = database.products.find(
            (item) => item.id === requested.productId && item.active,
          );
          if (!product || product.stock < requested.quantity)
            throw new Error(`Estoque insuficiente para ${requested.name}`);
          if (!Number.isInteger(requested.quantity) || requested.quantity <= 0)
            throw new Error("Quantidade inválida");
          return {
            productId: product.id,
            name: product.name,
            quantity: requested.quantity,
            unitPrice: product.price,
          };
        });
        const normalizedPhone = input.phone.replace(/\D/g, "");
        let customer = database.customers.find(
          (item) => item.phone.replace(/\D/g, "") === normalizedPhone,
        );
        const total = items.reduce(
          (sum, item) => sum + item.quantity * item.unitPrice,
          0,
        );
        if (customer) {
          customer.name = input.customerName.trim();
          customer.phone = input.phone.trim();
          customer.team = input.team.trim();
          customer.totalSpent += total;
          customer.lastPurchase = now;
        } else {
          customer = {
            id: randomUUID(),
            name: input.customerName.trim(),
            phone: input.phone.trim(),
            team: input.team.trim(),
            totalSpent: total,
            lastPurchase: now,
          };
          database.customers.unshift(customer);
        }
        const openCash = database.cashSessions.find(
          (session) => session.userId === user.id && !session.closedAt,
        );
        const sale = {
          id: randomUUID(),
          number:
            Math.max(1000, ...database.sales.map((item) => item.number)) + 1,
          customerId: customer.id,
          customerName: customer.name,
          phone: customer.phone,
          team: customer.team,
          paymentMethod: input.paymentMethod,
          total,
          items,
          seller: user.name,
          cashSessionId: openCash?.id,
          createdAt: now,
          status: "completed" as const,
        };
        database.sales.unshift(sale);
        for (const item of items) {
          const product = database.products.find(
            (current) => current.id === item.productId,
          )!;
          product.stock -= item.quantity;
          database.stockMovements.unshift({
            id: randomUUID(),
            productId: product.id,
            productName: product.name,
            quantity: -item.quantity,
            balanceAfter: product.stock,
            reason: `Venda #${sale.number}`,
            responsible: user.name,
            createdAt: now,
          });
        }
        if (input.paymentMethod === "Fiado")
          database.debts.unshift({
            id: randomUUID(),
            saleId: sale.id,
            customerId: customer.id,
            customerName: customer.name,
            phone: customer.phone,
            team: customer.team,
            amount: total,
            createdAt: now,
            status: "open",
          });
        return sale;
      }

      if (body.action === "saveProduct") {
        const input = body.product;
        if (
          !input?.name?.trim() ||
          !Number.isFinite(input.price) ||
          input.price < 0 ||
          !Number.isFinite(input.stock) ||
          input.stock < 0
        )
          throw new Error("Dados do produto inválidos");
        if (input.id) {
          const product = database.products.find((item) => item.id === input.id);
          if (!product) throw new Error("Produto não encontrado");
          Object.assign(product, {
            name: input.name.trim(),
            category: input.category?.trim() || "Geral",
            price: input.price,
            minStock: Math.max(0, input.minStock ?? product.minStock),
          });
          return product;
        }
        const nextCode =
          Math.max(
            0,
            ...database.products.map((item) =>
              Number(item.code.replace(/\D/g, "")),
            ),
          ) + 1;
        const product: Product = {
          id: randomUUID(),
          code: `PRD-${String(nextCode).padStart(3, "0")}`,
          name: input.name.trim(),
          category: input.category?.trim() || "Geral",
          price: input.price,
          stock: input.stock,
          minStock: Math.max(0, input.minStock ?? 5),
          active: true,
          favorite: false,
        };
        database.products.push(product);
        return product;
      }

      const id = body.id;
      if (!id) throw new Error("Registro não informado");

      if (body.action === "toggleProduct") {
        const product = database.products.find((item) => item.id === id);
        if (!product) throw new Error("Produto não encontrado");
        product.active = !product.active;
      } else if (body.action === "adjustStock") {
        const product = database.products.find((item) => item.id === id);
        const quantity = Number(body.quantity);
        if (!product) throw new Error("Produto não encontrado");
        if (!Number.isInteger(quantity) || quantity === 0 || !body.reason?.trim())
          throw new Error("Informe quantidade e motivo válidos");
        if (product.stock + quantity < 0)
          throw new Error("O estoque não pode ficar negativo");
        product.stock += quantity;
        database.stockMovements.unshift({
          id: randomUUID(),
          productId: product.id,
          productName: product.name,
          quantity,
          balanceAfter: product.stock,
          reason: body.reason.trim(),
          responsible: user.name,
          createdAt: now,
        });
      } else if (body.action === "payDebt") {
        const debt = database.debts.find((item) => item.id === id);
        if (!debt || debt.status !== "open")
          throw new Error("Fiado não encontrado ou já quitado");
        if (!body.method) throw new Error("Método não informado");
        debt.status = "paid";
        debt.paidAt = now;
        debt.paidMethod = body.method;
        debt.receivedBy = user.name;
      } else if (body.action === "cancelSale") {
        const sale = database.sales.find((item) => item.id === id);
        if (!sale || sale.status !== "completed")
          throw new Error("Venda não encontrada ou já cancelada");
        if (!body.reason?.trim()) throw new Error("Informe o motivo");
        sale.status = "cancelled";
        for (const item of sale.items) {
          const product = database.products.find(
            (current) => current.id === item.productId,
          );
          if (!product) continue;
          product.stock += item.quantity;
          database.stockMovements.unshift({
            id: randomUUID(),
            productId: product.id,
            productName: product.name,
            quantity: item.quantity,
            balanceAfter: product.stock,
            reason: `Cancelamento #${sale.number}: ${body.reason.trim()}`,
            responsible: user.name,
            createdAt: now,
          });
        }
        const customer = database.customers.find(
          (item) => item.id === sale.customerId,
        );
        if (customer) customer.totalSpent = Math.max(0, customer.totalSpent - sale.total);
        const debt = database.debts.find(
          (item) => item.saleId === sale.id && item.status === "open",
        );
        if (debt) debt.status = "cancelled";
      } else if (body.action === "deleteProduct") {
        database.products = database.products.filter((item) => item.id !== id);
      }
      return { ok: true };
    });
    return NextResponse.json({ result });
  } catch (caught) {
    return error(caught instanceof Error ? caught.message : "Falha ao salvar");
  }
}
