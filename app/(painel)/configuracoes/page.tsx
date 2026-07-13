"use client";

import { useState } from "react";
import { Database, RefreshCw, Save, Sheet } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";

export default function SettingsPage() {
  const { resetDemo } = useStore();
  const [savingPassword, setSavingPassword] = useState(false);
  const sync = async () => {
    try {
      const response = await fetch("/api/sheets/sync", { method: "POST" });
      if (!response.ok) throw new Error();
      toast.success("Google Sheets sincronizado");
    } catch {
      toast.error("Configure as credenciais do Google Sheets no .env");
    }
  };
  const changePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingPassword(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: data.get("currentPassword"),
          newPassword: data.get("newPassword"),
        }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Falha ao trocar senha");
      form.reset();
      toast.success("Senha alterada");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao trocar senha");
    } finally {
      setSavingPassword(false);
    }
  };
  return (
    <main className="page">
      <PageHeading
        title="Configurações"
        description="Integrações, preferências e manutenção do sistema."
      />
      <div className="grid-equal">
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Sheet
                  size={16}
                  style={{
                    display: "inline",
                    verticalAlign: -3,
                    marginRight: 7,
                  }}
                />
                Google Sheets
              </h2>
              <div className="card-subtitle">
                Sincronização de vendas e cadastros
              </div>
            </div>
            <span className="badge warning">Não configurado</span>
          </div>
          <div className="card-body">
            <p className="text-muted" style={{ fontSize: 12, lineHeight: 1.6 }}>
              Informe o ID da planilha e as credenciais da conta de serviço nas
              variáveis de ambiente. As abas Vendas, Clientes, Produtos, Fiados
              e Estoque serão atualizadas.
            </p>
            <button className="button button-secondary" onClick={sync}>
              <RefreshCw size={15} /> Sincronizar agora
            </button>
          </div>
        </article>
        <article className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Database
                  size={16}
                  style={{
                    display: "inline",
                    verticalAlign: -3,
                    marginRight: 7,
                  }}
                />
                Banco de dados JSON
              </h2>
              <div className="card-subtitle">
                Arquivo salvo no servidor da aplicação
              </div>
            </div>
            <span className="badge success">Ativo</span>
          </div>
          <div className="card-body">
            <p className="text-muted" style={{ fontSize: 12, lineHeight: 1.6 }}>
              Restaure produtos e apague vendas, clientes, fiados, caixas e
              movimentos. Os usuários cadastrados são mantidos.
            </p>
            <button
              className="button button-danger"
              onClick={async () => {
                if (confirm("Restaurar todos os dados de demonstração?")) {
                  try {
                    await resetDemo();
                    toast.success("Dados restaurados");
                  } catch (error) {
                    toast.error(
                      error instanceof Error
                        ? error.message
                        : "Não foi possível restaurar",
                    );
                  }
                }
              }}
            >
              <RefreshCw size={15} /> Restaurar demonstração
            </button>
          </div>
        </article>
      </div>
      <form className="card" style={{ marginTop: 15 }} onSubmit={changePassword}>
        <div className="card-header">
          <h2 className="card-title">Alterar minha senha</h2>
        </div>
        <div className="card-body">
          <div className="field-grid">
            <div className="field">
              <label className="label">Senha atual</label>
              <input
                className="input"
                name="currentPassword"
                type="password"
                required
              />
            </div>
            <div className="field">
              <label className="label">Nova senha</label>
              <input
                className="input"
                name="newPassword"
                type="password"
                minLength={6}
                required
              />
            </div>
          </div>
          <button
            className="button button-primary"
            style={{ marginTop: 16 }}
            disabled={savingPassword}
          >
            <Save size={15} /> {savingPassword ? "Salvando..." : "Alterar senha"}
          </button>
        </div>
      </form>
    </main>
  );
}
