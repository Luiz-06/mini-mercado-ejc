"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, Copy, Search, WalletCards } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";
import { money, shortDate } from "@/lib/format";
import type { Debt, PaymentMethod } from "@/lib/types";

export default function DebtsPage() {
  const { debts, payDebt } = useStore();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("open");
  const [paying, setPaying] = useState<Debt | null>(null);
  const [method, setMethod] = useState<Exclude<PaymentMethod, "Fiado">>("PIX");
  const rows = useMemo(
    () =>
      debts
        .filter(
          (d) =>
            (!status || d.status === status) &&
            `${d.customerName} ${d.phone} ${d.team}`
              .toLowerCase()
              .includes(search.toLowerCase()),
        )
        .sort((a, b) => b.amount - a.amount),
    [debts, search, status],
  );
  const open = debts.filter((d) => d.status === "open");
  const total = open.reduce((sum, d) => sum + d.amount, 0);
  const copyMessage = async (debt: Debt) => {
    const pix = process.env.NEXT_PUBLIC_PIX_KEY ?? "ejc@exemplo.com";
    const text = `Olá, ${debt.customerName}! Tudo bem? Consta um valor de ${money(debt.amount)} em aberto no Mini Mercado do EJC. Você pode pagar via PIX: ${pix}. Obrigado!`;
    await navigator.clipboard.writeText(text);
    toast.success("Mensagem de cobrança copiada");
  };
  return (
    <main className="page">
      <PageHeading
        title="Fiados"
        description="Acompanhe cobranças em aberto sem perder o histórico."
      />
      <section
        className="stat-grid"
        style={{
          gridTemplateColumns: "repeat(3,minmax(0,1fr))",
          marginBottom: 15,
        }}
      >
        <article className="card stat-card">
          <div className="stat-label">Valor em aberto</div>
          <div className="stat-value" style={{ color: "var(--danger)" }}>
            {money(total)}
          </div>
          <div className="stat-note">Total a receber</div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Cobranças pendentes</div>
          <div className="stat-value">{open.length}</div>
        </article>
        <article className="card stat-card">
          <div className="stat-label">Maior dívida</div>
          <div className="stat-value">
            {money(Math.max(0, ...open.map((d) => d.amount)))}
          </div>
        </article>
      </section>
      <div className="card">
        <div className="card-header" style={{ flexWrap: "wrap" }}>
          <div className="search-wrap" style={{ flex: "1 1 280px" }}>
            <Search size={16} />
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome, telefone ou equipe..."
            />
          </div>
          <select
            className="select"
            style={{ width: 150 }}
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="open">Em aberto</option>
            <option value="paid">Pagos</option>
            <option value="cancelled">Cancelados</option>
            <option value="">Todos</option>
          </select>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Equipe</th>
                <th>Data</th>
                <th>Dias em aberto</th>
                <th>Valor</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((debt, index) => {
                const days = Math.max(
                  0,
                  Math.floor(
                    (Date.now() - new Date(debt.createdAt).getTime()) /
                      86_400_000,
                  ),
                );
                return (
                  <tr
                    key={debt.id}
                    style={
                      index === 0 && debt.status === "open"
                        ? {
                            background:
                              "color-mix(in srgb, var(--danger) 5%, transparent)",
                          }
                        : undefined
                    }
                  >
                    <td>
                      <b>{debt.customerName}</b>
                      <div className="text-muted" style={{ fontSize: 10 }}>
                        {debt.phone}
                      </div>
                    </td>
                    <td>{debt.team}</td>
                    <td>{shortDate(debt.createdAt)}</td>
                    <td>{debt.status === "open" ? `${days} dias` : "—"}</td>
                    <td>
                      <b
                        style={{
                          color:
                            debt.status === "open"
                              ? "var(--danger)"
                              : undefined,
                        }}
                      >
                        {money(debt.amount)}
                      </b>
                    </td>
                    <td>
                      <span
                        className={`badge ${debt.status === "open" ? "warning" : debt.status === "paid" ? "success" : "danger"}`}
                      >
                        {debt.status === "open"
                          ? "Em aberto"
                          : debt.status === "paid"
                            ? "Pago"
                            : "Cancelado"}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6 }}>
                        {debt.status === "open" && (
                          <>
                            <button
                              className="button button-secondary"
                              onClick={() => copyMessage(debt)}
                            >
                              <Copy size={14} /> Cobrar
                            </button>
                            <button
                              className="button button-primary"
                              onClick={() => setPaying(debt)}
                            >
                              <CheckCircle2 size={14} /> Marcar pago
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!rows.length && (
            <div className="empty">
              <WalletCards
                size={29}
                style={{ margin: "0 auto 8px", opacity: 0.35 }}
              />
              Nenhuma cobrança encontrada.
            </div>
          )}
        </div>
      </div>
      {paying && (
        <div className="modal-backdrop">
          <div className="modal">
            <div className="modal-head">
              <div>
                <h2 className="card-title">Confirmar pagamento</h2>
                <div className="card-subtitle">
                  O histórico da dívida será preservado
                </div>
              </div>
              <button className="icon-button" onClick={() => setPaying(null)}>
                ×
              </button>
            </div>
            <div className="modal-content">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: 15,
                  background: "var(--surface-2)",
                  borderRadius: 11,
                  marginBottom: 16,
                }}
              >
                <div>
                  <b>{paying.customerName}</b>
                  <div className="text-muted" style={{ fontSize: 11 }}>
                    {paying.phone}
                  </div>
                </div>
                <b style={{ fontSize: 20 }}>{money(paying.amount)}</b>
              </div>
              <label className="label">Forma de pagamento recebida</label>
              <select
                className="select"
                value={method}
                onChange={(e) =>
                  setMethod(e.target.value as Exclude<PaymentMethod, "Fiado">)
                }
              >
                {["PIX", "Dinheiro", "Débito", "Crédito"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <div className="modal-actions">
              <button
                className="button button-secondary"
                onClick={() => setPaying(null)}
              >
                Cancelar
              </button>
              <button
                className="button button-primary"
                onClick={async () => {
                  try {
                    await payDebt(paying.id, method);
                    toast.success("Pagamento registrado");
                    setPaying(null);
                  } catch (error) {
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Não foi possível registrar o pagamento",
                    );
                  }
                }}
              >
                <CheckCircle2 size={15} /> Confirmar recebimento
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
