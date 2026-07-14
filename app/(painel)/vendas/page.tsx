"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Ban, Download, Eye, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { PaymentBadge } from "@/components/status-badge";
import { useStore } from "@/components/providers/store-provider";
import { money, shortDate } from "@/lib/format";
import type { PaymentMethod, Sale } from "@/lib/types";

type Period = "today" | "week" | "all";
type Status = "all" | "completed" | "cancelled" | "debt";

export default function SalesPage() {
  const { sales, debts, role, cancelSale, payDebt } = useStore();
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("");
  const [period, setPeriod] = useState<Period>("today");
  const [status, setStatus] = useState<Status>("all");
  const [selected, setSelected] = useState<Sale | null>(null);

  const openDebtSaleIds = useMemo(
    () => new Set(debts.filter((debt) => debt.status === "open").map((debt) => debt.saleId)),
    [debts],
  );
  const rows = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    if (period === "week") start.setDate(start.getDate() - 6);
    return sales.filter((sale) => {
      const matchesPeriod =
        period === "all" || new Date(sale.createdAt).getTime() >= start.getTime();
      const matchesStatus =
        status === "all" ||
        (status === "debt"
          ? openDebtSaleIds.has(sale.id)
          : sale.status === status);
      const text = `${sale.customerName} ${sale.phone} ${sale.number} ${sale.team} ${sale.seller} ${sale.items.map((item) => item.name).join(" ")}`;
      return (
        matchesPeriod &&
        matchesStatus &&
        (!payment || sale.paymentMethod === payment) &&
        text.toLowerCase().includes(search.toLowerCase())
      );
    });
  }, [sales, search, payment, period, status, openDebtSaleIds]);
  const total = rows
    .filter((sale) => sale.status === "completed")
    .reduce((sum, sale) => sum + sale.total, 0);
  const selectedDebt = selected
    ? debts.find((debt) => debt.saleId === selected.id && debt.status === "open")
    : undefined;

  const exportCsv = () => {
    const csv = [
      "Venda,Data,Cliente,Telefone,Equipe,Pagamento,Vendedor,Total,Status",
      ...rows.map((sale) =>
        [
          sale.number,
          sale.createdAt,
          sale.customerName,
          sale.phone,
          sale.team,
          sale.paymentMethod,
          sale.seller,
          sale.total.toFixed(2),
          sale.status,
        ].join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "vendas.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <main className="page">
      <PageHeading
        title="Vendas"
        action={
          <Link href="/vendas/nova" className="button button-primary">
            <Plus size={16} /> Vender
          </Link>
        }
      />
      <div className="filter-summary">
        <span><b>{rows.length}</b> vendas</span>
        <span><b>{money(total)}</b> no filtro</span>
        {role === "admin" && (
          <span><b>{openDebtSaleIds.size}</b> fiados abertos</span>
        )}
      </div>
      <div className="card">
        <div className="filter-bar">
          <div className="search-wrap filter-search">
            <Search size={16} />
            <input
              className="input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cliente, telefone, equipe ou produto..."
            />
          </div>
          <select
            className="select"
            value={period}
            onChange={(event) => setPeriod(event.target.value as Period)}
          >
            <option value="today">Hoje</option>
            <option value="week">Últimos 7 dias</option>
            <option value="all">Todo o período</option>
          </select>
          <select
            className="select"
            value={payment}
            onChange={(event) => setPayment(event.target.value)}
          >
            <option value="">Pagamento</option>
            {(["Dinheiro", "PIX", "Débito", "Crédito", "Fiado"] as PaymentMethod[]).map(
              (method) => <option key={method}>{method}</option>,
            )}
          </select>
          <select
            className="select"
            value={status}
            onChange={(event) => setStatus(event.target.value as Status)}
          >
            <option value="all">Todos os status</option>
            <option value="completed">Concluídas</option>
            <option value="cancelled">Canceladas</option>
            {role === "admin" && <option value="debt">Fiados em aberto</option>}
          </select>
          <button className="button button-secondary" onClick={exportCsv}>
            <Download size={15} /> CSV
          </button>
        </div>
        <div className="table-wrap">
          <table className="table sales-table">
            <thead>
              <tr>
                <th>Venda</th>
                <th>Cliente</th>
                <th>Pagamento</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((sale) => {
                const openDebt = openDebtSaleIds.has(sale.id);
                return (
                  <tr key={sale.id}>
                    <td>
                      <b>#{sale.number}</b>
                      <div className="text-muted row-detail">
                        {shortDate(sale.createdAt)} · {sale.seller}
                      </div>
                    </td>
                    <td>
                      <b>{sale.customerName}</b>
                      <div className="text-muted row-detail">
                        {sale.phone} · {sale.team}
                      </div>
                    </td>
                    <td><PaymentBadge method={sale.paymentMethod} /></td>
                    <td><b>{money(sale.total)}</b></td>
                    <td>
                      <span
                        className={`badge ${sale.status === "cancelled" ? "danger" : openDebt ? "warning" : "success"}`}
                      >
                        {sale.status === "cancelled"
                          ? "Cancelada"
                          : openDebt
                            ? "Fiado aberto"
                            : "Concluída"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        onClick={() => setSelected(sale)}
                        aria-label="Ver venda"
                      >
                        <Eye size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && <div className="empty">Nenhuma venda encontrada.</div>}
        </div>
      </div>
      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <div className="modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 className="card-title">Venda #{selected.number}</h2>
                <div className="card-subtitle">
                  {selected.customerName} · {shortDate(selected.createdAt)}
                </div>
              </div>
              <button className="icon-button" onClick={() => setSelected(null)}>×</button>
            </div>
            <div className="modal-content">
              {selected.items.map((item) => (
                <div className="sale-detail-row" key={item.productId}>
                  <span>{item.quantity}× {item.name}</span>
                  <b>{money(item.quantity * item.unitPrice)}</b>
                </div>
              ))}
              <div className="sale-detail-total">
                <b>Total</b><b>{money(selected.total)}</b>
              </div>
              {selectedDebt && role === "admin" && (
                <div className="debt-actions">
                  <span>Quitar fiado com:</span>
                  <div>
                    {(["PIX", "Dinheiro", "Débito", "Crédito"] as const).map(
                      (method) => (
                        <button
                          className="button button-secondary"
                          key={method}
                          onClick={async () => {
                            try {
                              await payDebt(selectedDebt.id, method);
                              toast.success("Fiado quitado");
                            } catch (error) {
                              toast.error(
                                error instanceof Error ? error.message : "Falha ao quitar",
                              );
                            }
                          }}
                        >
                          {method}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-actions">
              {role === "admin" && selected.status === "completed" && (
                <button
                  className="button button-danger"
                  onClick={async () => {
                    const reason = prompt("Motivo do cancelamento:");
                    if (!reason) return;
                    try {
                      await cancelSale(selected.id, reason);
                      toast.success("Venda cancelada");
                      setSelected(null);
                    } catch (error) {
                      toast.error(
                        error instanceof Error ? error.message : "Falha ao cancelar",
                      );
                    }
                  }}
                >
                  <Ban size={14} /> Cancelar
                </button>
              )}
              <button className="button button-primary" onClick={() => setSelected(null)}>
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
