"use client";

import { useMemo, useState } from "react";
import { FileSpreadsheet, Printer } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";
import { money } from "@/lib/format";

const startOfDay = (date: Date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};
const xmlEscape = (value: unknown) =>
  String(value ?? "").replace(
    /[<>&'\"]/g,
    (char) =>
      ({
        "<": "&lt;",
        ">": "&gt;",
        "&": "&amp;",
        "'": "&apos;",
        '"': "&quot;",
      })[char]!,
  );

export default function ReportsPage() {
  const { sales } = useStore();
  const [period, setPeriod] = useState("today");
  const [team, setTeam] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const filtered = useMemo(() => {
    const today = startOfDay(new Date());
    let start: Date | null = null;
    let end: Date | null = null;
    if (period === "today") {
      start = today;
      end = new Date(today.getTime() + 86_400_000);
    }
    if (period === "yesterday") {
      start = new Date(today.getTime() - 86_400_000);
      end = today;
    }
    if (period === "week") {
      const weekday = (today.getDay() + 6) % 7;
      start = new Date(today.getTime() - weekday * 86_400_000);
    }
    if (period === "month")
      start = new Date(today.getFullYear(), today.getMonth(), 1);
    if (period === "custom") {
      start = from ? startOfDay(new Date(`${from}T12:00:00`)) : null;
      end = to
        ? new Date(
            startOfDay(new Date(`${to}T12:00:00`)).getTime() + 86_400_000,
          )
        : null;
    }
    const normalized = query.trim().toLowerCase();
    return sales.filter((sale) => {
      const date = new Date(sale.createdAt);
      const matchesDate = (!start || date >= start) && (!end || date < end);
      const searchable =
        `${sale.customerName} ${sale.phone} ${sale.seller} ${sale.paymentMethod} ${sale.items.map((item) => item.name).join(" ")}`.toLowerCase();
      return (
        sale.status === "completed" &&
        matchesDate &&
        (!team || sale.team === team) &&
        (!normalized || searchable.includes(normalized))
      );
    });
  }, [sales, period, team, query, from, to]);
  const total = filtered.reduce((sum, sale) => sum + sale.total, 0);
  const byPayment = Object.entries(
    filtered.reduce<Record<string, number>>(
      (acc, sale) => ({
        ...acc,
        [sale.paymentMethod]: (acc[sale.paymentMethod] ?? 0) + sale.total,
      }),
      {},
    ),
  ).map(([name, value]) => ({ name, value }));
  const byTeam = Object.entries(
    filtered.reduce<Record<string, number>>(
      (acc, sale) => ({
        ...acc,
        [sale.team]: (acc[sale.team] ?? 0) + sale.total,
      }),
      {},
    ),
  ).sort((a, b) => b[1] - a[1]);
  const byProduct = Object.entries(
    filtered
      .flatMap((sale) => sale.items)
      .reduce<
        Record<string, number>
      >((acc, item) => ({ ...acc, [item.name]: (acc[item.name] ?? 0) + item.quantity }), {}),
  ).sort((a, b) => b[1] - a[1]);

  const exportExcel = () => {
    const headers = [
      "Venda",
      "Data",
      "Cliente",
      "Telefone",
      "Equipe",
      "Pagamento",
      "Vendedor",
      "Total",
    ];
    const rows = filtered.map((sale) => [
      sale.number,
      sale.createdAt,
      sale.customerName,
      sale.phone,
      sale.team,
      sale.paymentMethod,
      sale.seller,
      sale.total,
    ]);
    const table = [headers, ...rows]
      .map(
        (row) =>
          `<Row>${row.map((cell) => `<Cell><Data ss:Type="${typeof cell === "number" ? "Number" : "String"}">${xmlEscape(cell)}</Data></Cell>`).join("")}</Row>`,
      )
      .join("");
    const xml = `<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Vendas"><Table>${table}</Table></Worksheet></Workbook>`;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff", xml], {
        type: "application/vnd.ms-excel;charset=utf-8",
      }),
    );
    link.download = "relatorio-mini-mercado.xls";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <main className="page">
      <PageHeading
        title="Relatórios"
        description="Analise os resultados e exporte os dados do evento."
        action={
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="button button-secondary"
              onClick={() => window.print()}
            >
              <Printer size={15} /> PDF / Imprimir
            </button>
            <button className="button button-primary" onClick={exportExcel}>
              <FileSpreadsheet size={15} /> Excel
            </button>
          </div>
        }
      />
      <div className="card" style={{ marginBottom: 15 }}>
        <div className="card-body">
          <div className="field-grid">
            <div className="field">
              <label className="label">Período</label>
              <select
                className="select"
                value={period}
                onChange={(event) => setPeriod(event.target.value)}
              >
                <option value="today">Hoje</option>
                <option value="yesterday">Ontem</option>
                <option value="week">Esta semana</option>
                <option value="month">Este mês</option>
                <option value="all">Todo o período</option>
                <option value="custom">Personalizado</option>
              </select>
            </div>
            <div className="field">
              <label className="label">Equipe</label>
              <select
                className="select"
                value={team}
                onChange={(event) => setTeam(event.target.value)}
              >
                <option value="">Todas as equipes</option>
                {Array.from(new Set(sales.map((sale) => sale.team))).map(
                  (item) => (
                    <option key={item}>{item}</option>
                  ),
                )}
              </select>
            </div>
            <div className="field">
              <label className="label">Produto, cliente ou vendedor</label>
              <input
                className="input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Pesquisar..."
              />
            </div>
          </div>
          {period === "custom" && (
            <div className="field-grid" style={{ marginTop: 12 }}>
              <div className="field">
                <label className="label">Data inicial</label>
                <input
                  className="input"
                  type="date"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </div>
              <div className="field">
                <label className="label">Data final</label>
                <input
                  className="input"
                  type="date"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </div>
            </div>
          )}
        </div>
      </div>
      <section
        className="stat-grid"
        style={{ gridTemplateColumns: "repeat(4,minmax(0,1fr))" }}
      >
        <article className="card stat-card">
          <div className="stat-label">Total vendido</div>
          <div className="stat-value">{money(total)}</div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Vendas</div>
          <div className="stat-value">{filtered.length}</div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Ticket médio</div>
          <div className="stat-value">
            {money(filtered.length ? total / filtered.length : 0)}
          </div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Clientes atendidos</div>
          <div className="stat-value">
            {new Set(filtered.map((sale) => sale.customerId)).size}
          </div>
        </article>
      </section>
      <section className="grid-2">
        <article className="card">
          <div className="card-header">
            <h2 className="card-title">Vendas por pagamento</h2>
          </div>
          <div className="card-body" style={{ height: 290 }}>
            {byPayment.length ? (
              <ResponsiveContainer>
                <BarChart
                  data={byPayment}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid horizontal={false} stroke="var(--border)" />
                  <XAxis type="number" hide />
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    width={70}
                    tick={{ fill: "var(--muted)", fontSize: 11 }}
                  />
                  <Tooltip formatter={(value) => money(Number(value))} />
                  <Bar dataKey="value" fill="#25875e" radius={[0, 5, 5, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="empty">Sem vendas no período.</div>
            )}
          </div>
        </article>
        <article className="card">
          <div className="card-header">
            <h2 className="card-title">Produtos mais vendidos</h2>
          </div>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Produto</th>
                  <th>Quantidade</th>
                </tr>
              </thead>
              <tbody>
                {byProduct.map(([name, value], index) => (
                  <tr key={name}>
                    <td>
                      <b>
                        {index + 1}. {name}
                      </b>
                    </td>
                    <td>{value} un.</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!byProduct.length && (
              <div className="empty">Sem produtos no período.</div>
            )}
          </div>
        </article>
      </section>
      <article className="card" style={{ marginTop: 15 }}>
        <div className="card-header">
          <h2 className="card-title">Ranking das equipes</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Posição</th>
                <th>Equipe</th>
                <th>Total consumido</th>
              </tr>
            </thead>
            <tbody>
              {byTeam.map(([name, value], index) => (
                <tr key={name}>
                  <td>#{index + 1}</td>
                  <td>
                    <b>{name}</b>
                  </td>
                  <td>
                    <b>{money(value)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </main>
  );
}
