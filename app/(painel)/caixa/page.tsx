"use client";

import { useCallback, useEffect, useState } from "react";
import { Banknote, LockKeyhole, UnlockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";
import { money, shortDate } from "@/lib/format";

interface CashSession {
  id: string;
  openedAt: string;
  openingAmount: number;
}

export default function CashPage() {
  const { sales, seller } = useStore();
  const [session, setSession] = useState<CashSession | null>(null);
  const [openingAmount, setOpeningAmount] = useState(100);
  const [closingAmount, setClosingAmount] = useState(0);
  const [loading, setLoading] = useState(false);
  const completedSales = sales.filter((sale) => sale.status === "completed");
  const sessionSales = session
    ? completedSales.filter((sale) => sale.cashSessionId === session.id)
    : [];
  const total = sessionSales.reduce((sum, sale) => sum + sale.total, 0);
  const loadSession = useCallback(async () => {
    const response = await fetch("/api/cash", { cache: "no-store" });
    const body = (await response.json()) as {
      error?: string;
      session?: {
        id: string;
        openedAt: string;
        openingAmount: number;
      } | null;
    };
    if (!response.ok) throw new Error(body.error || "Falha ao consultar caixa");
    const data = body.session;
    setSession(
      data
        ? {
            id: data.id,
            openedAt: data.openedAt,
            openingAmount: Number(data.openingAmount),
          }
        : null,
    );
  }, []);
  useEffect(() => {
    void loadSession().catch(() => toast.error("Falha ao consultar o caixa"));
  }, [loadSession]);

  const toggleCash = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/cash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: session ? "close" : "open",
          amount: session ? closingAmount : openingAmount,
        }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Falha ao atualizar caixa");
      await loadSession();
      toast.success(
        session ? "Caixa fechado com sucesso" : "Caixa aberto com sucesso",
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Não foi possível atualizar o caixa",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page">
      <PageHeading
        title="Caixa"
        description="Abertura, fechamento e conferência por operador."
        action={
          <button
            className={`button ${session ? "button-danger" : "button-primary"}`}
            onClick={toggleCash}
            disabled={loading}
          >
            {session ? <LockKeyhole size={16} /> : <UnlockKeyhole size={16} />}
            {loading
              ? "Processando..."
              : session
                ? "Fechar caixa"
                : "Abrir caixa"}
          </button>
        }
      />
      <div className="grid-equal">
        <article className="card">
          <div className="card-header">
            <h2 className="card-title">Caixa atual</h2>
            <span className={`badge ${session ? "success" : "danger"}`}>
              {session ? "Aberto" : "Fechado"}
            </span>
          </div>
          <div className="card-body">
            <div className="stat-label">Operador</div>
            <div style={{ fontSize: 17, fontWeight: 800, marginTop: 5 }}>
              {seller}
            </div>
            <div className="stat-label" style={{ marginTop: 20 }}>
              Total processado
            </div>
            <div className="stat-value">{money(total)}</div>
            {session ? (
              <div
                className="text-muted"
                style={{ fontSize: 11, marginTop: 14 }}
              >
                Aberto em {shortDate(session.openedAt)} • Fundo:{" "}
                {money(session.openingAmount)}
              </div>
            ) : (
              <div className="field" style={{ marginTop: 16 }}>
                <label className="label">Fundo de abertura</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={openingAmount}
                  onChange={(event) =>
                    setOpeningAmount(Number(event.target.value))
                  }
                />
              </div>
            )}
            {session && (
              <div className="field" style={{ marginTop: 16 }}>
                <label className="label">Valor contado no fechamento</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="0.01"
                  value={closingAmount}
                  onChange={(event) =>
                    setClosingAmount(Number(event.target.value))
                  }
                />
              </div>
            )}
          </div>
        </article>
        <article className="card">
          <div className="card-header">
            <h2 className="card-title">Resumo por pagamento</h2>
            <Banknote size={17} color="var(--brand)" />
          </div>
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {["Dinheiro", "PIX", "Débito", "Crédito", "Fiado"].map(
                  (method) => (
                    <tr key={method}>
                      <td>{method}</td>
                      <td style={{ textAlign: "right" }}>
                        <b>
                          {money(
                            sessionSales
                              .filter((sale) => sale.paymentMethod === method)
                              .reduce((sum, sale) => sum + sale.total, 0),
                          )}
                        </b>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </article>
      </div>
      <article className="card" style={{ marginTop: 15 }}>
        <div className="card-header">
          <h2 className="card-title">Sessão atual</h2>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Operador</th>
                <th>Abertura</th>
                <th>Vendas visíveis</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  <b>{seller}</b>
                </td>
                <td>{session ? shortDate(session.openedAt) : "—"}</td>
                <td>{sessionSales.length}</td>
                <td>
                  <b>{money(total)}</b>
                </td>
                <td>
                  <span className={`badge ${session ? "success" : "danger"}`}>
                    {session ? "Aberto" : "Fechado"}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </article>
    </main>
  );
}
