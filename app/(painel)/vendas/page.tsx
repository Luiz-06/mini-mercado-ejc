"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Ban, Download, Eye, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { PaymentBadge } from "@/components/status-badge";
import { useStore } from "@/components/providers/store-provider";
import { money, shortDate } from "@/lib/format";
import type { Sale } from "@/lib/types";

export default function SalesPage() {
  const { sales, cancelSale } = useStore();
  const [search, setSearch] = useState("");
  const [payment, setPayment] = useState("");
  const [selected, setSelected] = useState<Sale | null>(null);
  const rows = useMemo(
    () =>
      sales.filter(
        (sale) =>
          (!payment || sale.paymentMethod === payment) &&
          `${sale.customerName} ${sale.phone} ${sale.number} ${sale.team}`
            .toLowerCase()
            .includes(search.toLowerCase()),
      ),
    [sales, search, payment],
  );
  const exportCsv = () => {
    const csv = [
      "Venda,Data,Cliente,Telefone,Equipe,Pagamento,Vendedor,Total",
      ...rows.map((s) =>
        [
          s.number,
          s.createdAt,
          s.customerName,
          s.phone,
          s.team,
          s.paymentMethod,
          s.seller,
          s.total.toFixed(2),
        ].join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
    );
    link.download = "vendas-ejc.csv";
    link.click();
    URL.revokeObjectURL(link.href);
  };
  return (
    <main className="page">
      <PageHeading
        title="Vendas"
        description="Consulte as vendas e acompanhe cada transação."
        action={
          <Link href="/vendas/nova" className="button button-primary">
            <Plus size={16} /> Nova venda
          </Link>
        }
      />
      <div className="card">
        <div className="card-header" style={{ flexWrap: "wrap" }}>
          <div className="search-wrap" style={{ flex: "1 1 260px" }}>
            <Search size={16} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cliente, telefone, equipe ou número..."
            />
          </div>
          <select
            className="select"
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
            style={{ width: 160 }}
          >
            <option value="">Todos pagamentos</option>
            {["Dinheiro", "PIX", "Débito", "Crédito", "Fiado"].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
          <button className="button button-secondary" onClick={exportCsv}>
            <Download size={15} /> Exportar CSV
          </button>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Venda</th>
                <th>Data e hora</th>
                <th>Cliente</th>
                <th>Equipe</th>
                <th>Pagamento</th>
                <th>Vendedor</th>
                <th>Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((sale) => (
                <tr key={sale.id}>
                  <td>
                    <b>#{sale.number}</b>
                  </td>
                  <td>{shortDate(sale.createdAt)}</td>
                  <td>
                    <b>{sale.customerName}</b>
                    <div className="text-muted" style={{ fontSize: 10 }}>
                      {sale.phone}
                    </div>
                  </td>
                  <td>{sale.team}</td>
                  <td>
                    <PaymentBadge method={sale.paymentMethod} />
                  </td>
                  <td>{sale.seller}</td>
                  <td>
                    <b>{money(sale.total)}</b>
                  </td>
                  <td>
                    <button
                      className="icon-button"
                      onClick={() => setSelected(sale)}
                    >
                      <Eye size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <div className="empty">Nenhuma venda encontrada.</div>
          )}
        </div>
      </div>
      {selected && (
        <div className="modal-backdrop" onMouseDown={() => setSelected(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2 className="card-title">Venda #{selected.number}</h2>
                <div className="card-subtitle">
                  {shortDate(selected.createdAt)} • {selected.seller}
                </div>
              </div>
              <button className="icon-button" onClick={() => setSelected(null)}>
                ×
              </button>
            </div>
            <div className="modal-content">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: 18,
                }}
              >
                <div>
                  <div className="label">CLIENTE</div>
                  <b>{selected.customerName}</b>
                  <div className="text-muted" style={{ fontSize: 12 }}>
                    {selected.phone} • {selected.team}
                  </div>
                </div>
                <PaymentBadge method={selected.paymentMethod} />
              </div>
              {selected.items.map((item) => (
                <div
                  key={item.productId}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "11px 0",
                    borderBottom: "1px solid var(--border)",
                    fontSize: 12,
                  }}
                >
                  <span>
                    {item.quantity}× {item.name}
                  </span>
                  <b>{money(item.quantity * item.unitPrice)}</b>
                </div>
              ))}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  paddingTop: 18,
                  fontSize: 20,
                }}
              >
                <b>Total</b>
                <b>{money(selected.total)}</b>
              </div>
            </div>
            <div className="modal-actions">
              {selected.status === "completed" && (
                <button
                  className="button button-danger"
                  onClick={async () => {
                    const reason = prompt("Motivo do cancelamento:");
                    if (!reason) return;
                    try {
                      await cancelSale(selected.id, reason);
                      toast.success("Venda cancelada e estoque devolvido");
                      setSelected(null);
                    } catch {
                      toast.error("Não foi possível cancelar");
                    }
                  }}
                >
                  <Ban size={14} /> Cancelar venda
                </button>
              )}
              <button
                className="button button-secondary"
                onClick={() => window.print()}
              >
                Imprimir comprovante
              </button>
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
