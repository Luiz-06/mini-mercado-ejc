"use client";

import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CircleAlert,
  PackageCheck,
  ReceiptText,
  ShoppingBag,
  Users,
} from "lucide-react";
import { useStore } from "@/components/providers/store-provider";
import { PaymentChart, SalesChart } from "@/components/dashboard-charts";
import { PageHeading } from "@/components/page-heading";
import { money, shortDate } from "@/lib/format";

export default function DashboardPage() {
  const { sales, products, customers, debts, seller } = useStore();
  const today = new Date().toDateString();
  const todaySales = sales.filter(
    (sale) =>
      new Date(sale.createdAt).toDateString() === today &&
      sale.status === "completed",
  );
  const todayTotal = todaySales.reduce((sum, sale) => sum + sale.total, 0);
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const yesterdaySales = sales.filter((sale) => {
    const date = new Date(sale.createdAt);
    return (
      date >= new Date(todayStart.getTime() - 86_400_000) &&
      date < todayStart &&
      sale.status === "completed"
    );
  });
  const yesterdayTotal = yesterdaySales.reduce(
    (sum, sale) => sum + sale.total,
    0,
  );
  const openDebts = debts.filter((debt) => debt.status === "open");
  const debtTotal = openDebts.reduce((sum, debt) => sum + debt.amount, 0);
  const lowStock = products.filter((p) => p.stock <= p.minStock).length;
  const stats = [
    {
      label: "Vendido hoje",
      value: money(todayTotal),
      note: yesterdayTotal
        ? `${todayTotal >= yesterdayTotal ? "+" : ""}${Math.round(((todayTotal - yesterdayTotal) / yesterdayTotal) * 100)}% desde ontem`
        : "Sem base de comparação",
      icon: Banknote,
      color: "#1d8357",
      bg: "#e7f6ed",
    },
    {
      label: "Vendas hoje",
      value: String(todaySales.length),
      note:
        "Ticket médio " +
        money(todaySales.length ? todayTotal / todaySales.length : 0),
      icon: ReceiptText,
      color: "#4771bc",
      bg: "#eaf0fc",
    },
    {
      label: "Clientes",
      value: String(customers.length),
      note: `${new Set(todaySales.map((sale) => sale.customerId)).size} atendidos hoje`,
      icon: Users,
      color: "#8065bd",
      bg: "#f0ecfa",
    },
    {
      label: "Fiados em aberto",
      value: money(debtTotal),
      note: `${openDebts.length} cobranças pendentes`,
      icon: CircleAlert,
      color: "#cc713a",
      bg: "#fff0e5",
    },
    {
      label: "Estoque baixo",
      value: String(lowStock),
      note: "Requer atenção",
      icon: PackageCheck,
      color: "#ce4c4c",
      bg: "#ffebeb",
    },
  ];
  const soldByProduct = todaySales
    .flatMap((sale) => sale.items)
    .reduce<
      Record<string, number>
    >((acc, item) => ({ ...acc, [item.productId]: (acc[item.productId] ?? 0) + item.quantity }), {});
  const popular = products
    .slice()
    .sort((a, b) => (soldByProduct[b.id] ?? 0) - (soldByProduct[a.id] ?? 0))
    .slice(0, 5);
  const chartSales = Object.entries(
    todaySales.reduce<Record<string, number>>((acc, sale) => {
      const hour = `${String(new Date(sale.createdAt).getHours()).padStart(2, "0")}h`;
      return { ...acc, [hour]: (acc[hour] ?? 0) + sale.total };
    }, {}),
  )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time, value]) => ({ time, value }));
  const colors = ["#21845a", "#e9a83c", "#6084c6", "#df6a67", "#8065bd"];
  const paymentData = Object.entries(
    todaySales.reduce<Record<string, number>>(
      (acc, sale) => ({
        ...acc,
        [sale.paymentMethod]: (acc[sale.paymentMethod] ?? 0) + sale.total,
      }),
      {},
    ),
  ).map(([name, value], index) => ({
    name,
    value,
    color: colors[index % colors.length],
  }));
  return (
    <main className="page">
      <PageHeading
        title={`Olá, ${seller.split(" ")[0]}!`}
        description="Acompanhe o movimento do Mini Mercado em tempo real."
        action={
          <Link className="button button-primary" href="/vendas/nova">
            <ShoppingBag size={16} /> Nova venda
          </Link>
        }
      />
      <section className="stat-grid">
        {stats.map(({ icon: Icon, ...stat }) => (
          <article className="card stat-card" key={stat.label}>
            <div
              className="stat-icon"
              style={{ color: stat.color, background: stat.bg }}
            >
              <Icon size={18} />
            </div>
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-note">{stat.note}</div>
          </article>
        ))}
      </section>
      <section className="grid-2">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Vendas ao longo do dia</h2>
              <div className="card-subtitle">Valores agrupados por horário</div>
            </div>
            <span className="badge">Hoje</span>
          </div>
          <div className="card-body">
            <SalesChart data={chartSales} />
          </div>
        </article>
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Formas de pagamento</h2>
              <div className="card-subtitle">
                Distribuição das vendas de hoje
              </div>
            </div>
          </div>
          <div className="card-body">
            <PaymentChart data={paymentData} />
          </div>
        </article>
      </section>
      <section className="grid-equal">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Últimas vendas</h2>
              <div className="card-subtitle">Atualizado agora</div>
            </div>
            <Link href="/vendas" className="button button-ghost">
              Ver todas <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {sales.slice(0, 5).map((sale) => (
                  <tr key={sale.id}>
                    <td>
                      <b>{sale.customerName}</b>
                      <div
                        className="text-muted"
                        style={{ fontSize: 10, marginTop: 3 }}
                      >
                        {shortDate(sale.createdAt)} • {sale.seller}
                      </div>
                    </td>
                    <td>
                      <span
                        className={`badge ${sale.paymentMethod === "Fiado" ? "warning" : "success"}`}
                      >
                        {sale.paymentMethod}
                      </span>
                    </td>
                    <td style={{ textAlign: "right", fontWeight: 800 }}>
                      {money(sale.total)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Produtos em destaque</h2>
              <div className="card-subtitle">Visão rápida do estoque</div>
            </div>
            <Link href="/estoque" className="button button-ghost">
              Gerenciar <ArrowRight size={14} />
            </Link>
          </div>
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {popular.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 9,
                          background: "var(--brand-soft)",
                          display: "grid",
                          placeItems: "center",
                          color: "var(--brand)",
                        }}
                      >
                        <PackageCheck size={16} />
                      </div>
                    </td>
                    <td>
                      <b>{product.name}</b>
                      <div
                        className="text-muted"
                        style={{ fontSize: 10, marginTop: 3 }}
                      >
                        {product.category}
                      </div>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <b>{product.stock} un.</b>
                      <div
                        className={
                          product.stock <= product.minStock
                            ? "badge warning"
                            : "text-muted"
                        }
                        style={{ fontSize: 9, marginTop: 3 }}
                      >
                        {product.stock <= product.minStock
                          ? "Estoque baixo"
                          : "Disponível"}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </main>
  );
}
