"use client";

import { useMemo, useState } from "react";
import { Eye, Search, Users } from "lucide-react";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";
import { money, shortDate } from "@/lib/format";
import type { Customer } from "@/lib/types";

export default function CustomersPage() {
  const { customers, sales, debts } = useStore();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null);
  const rows = useMemo(
    () =>
      customers
        .filter((c) =>
          `${c.name} ${c.phone} ${c.team}`
            .toLowerCase()
            .includes(search.toLowerCase()),
        )
        .sort((a, b) => b.totalSpent - a.totalSpent),
    [customers, search],
  );
  const customerSales = selected
    ? sales.filter((s) => s.customerId === selected.id)
    : [];
  const customerDebts = selected
    ? debts.filter((d) => d.customerId === selected.id)
    : [];
  return (
    <main className="page">
      <PageHeading
        title="Clientes"
        description="Consulte histórico, gastos e dívidas de cada pessoa."
      />
      <div className="card">
        <div className="card-header">
          <div className="search-wrap" style={{ width: "min(500px,100%)" }}>
            <Search size={16} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, telefone ou equipe..."
            />
          </div>
          <span className="badge">
            <Users size={12} /> {rows.length} clientes
          </span>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Equipe</th>
                <th>Telefone</th>
                <th>Total gasto</th>
                <th>Última compra</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((customer) => (
                <tr key={customer.id}>
                  <td>
                    <b>{customer.name}</b>
                  </td>
                  <td>
                    <span className="badge">{customer.team}</span>
                  </td>
                  <td>{customer.phone}</td>
                  <td>
                    <b>{money(customer.totalSpent)}</b>
                  </td>
                  <td>
                    {customer.lastPurchase
                      ? shortDate(customer.lastPurchase)
                      : "—"}
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      onClick={() => setSelected(customer)}
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 className="card-title">{selected.name}</h2>
                <div className="card-subtitle">
                  {selected.phone} • {selected.team}
                </div>
              </div>
              <button className="icon-button" onClick={() => setSelected(null)}>
                ×
              </button>
            </div>
            <div className="modal-content">
              <div
                className="stat-grid"
                style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 20 }}
              >
                <div className="card stat-card">
                  <div className="stat-label">Total gasto</div>
                  <div className="stat-value">{money(selected.totalSpent)}</div>
                </div>
                <div className="card stat-card">
                  <div className="stat-label">Em aberto</div>
                  <div
                    className="stat-value"
                    style={{ color: "var(--danger)" }}
                  >
                    {money(
                      customerDebts
                        .filter((d) => d.status === "open")
                        .reduce((s, d) => s + d.amount, 0),
                    )}
                  </div>
                </div>
              </div>
              <h3 className="card-title" style={{ marginBottom: 8 }}>
                Histórico de compras
              </h3>
              {customerSales.length ? (
                customerSales.map((sale) => (
                  <div
                    key={sale.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      padding: "11px 0",
                      borderBottom: "1px solid var(--border)",
                      fontSize: 12,
                    }}
                  >
                    <span>
                      #{sale.number} • {shortDate(sale.createdAt)}
                      <small
                        className="text-muted"
                        style={{ display: "block", marginTop: 3 }}
                      >
                        {sale.items
                          .map((i) => `${i.quantity}× ${i.name}`)
                          .join(", ")}
                      </small>
                    </span>
                    <b>{money(sale.total)}</b>
                  </div>
                ))
              ) : (
                <div className="empty">Sem compras registradas.</div>
              )}
            </div>
            <div className="modal-actions">
              <button
                className="button button-primary"
                onClick={() => setSelected(null)}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
