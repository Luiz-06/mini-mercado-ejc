"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw, Save } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";
import { useStore } from "@/components/providers/store-provider";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "admin" | "seller";
}

export default function SettingsPage() {
  const { resetDemo } = useStore();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [savingUser, setSavingUser] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const loadUsers = useCallback(async () => {
    const response = await fetch("/api/admin/users", { cache: "no-store" });
    if (!response.ok) throw new Error("Falha ao carregar usuários");
    const body = (await response.json()) as { users: UserRow[] };
    setUsers(body.users);
  }, []);
  useEffect(() => {
    void loadUsers().catch(() => toast.error("Falha ao carregar usuários"));
  }, [loadUsers]);

  const createUser = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingUser(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          password: data.get("password"),
        }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error || "Falha ao cadastrar");
      form.reset();
      await loadUsers();
      toast.success("Vendedor cadastrado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao cadastrar");
    } finally {
      setSavingUser(false);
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
      <PageHeading title="Ajustes" />
      <div className="grid-equal settings-grid">
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Usuários</h2>
          </div>
          <div className="simple-list">
            {users.map((user) => (
              <div key={user.id}>
                <span><b>{user.name}</b><small>{user.email}</small></span>
                <span className="badge">{user.role === "admin" ? "Admin" : "Vendedor"}</span>
              </div>
            ))}
          </div>
          <form className="card-body compact-form" onSubmit={createUser}>
            <h3>Novo vendedor</h3>
            <input className="input" name="name" placeholder="Nome" required />
            <input className="input" name="email" type="email" placeholder="E-mail" required />
            <input
              className="input"
              name="password"
              type="password"
              minLength={6}
              placeholder="Senha inicial"
              required
            />
            <button className="button button-primary" disabled={savingUser}>
              <Plus size={15} /> {savingUser ? "Salvando..." : "Adicionar"}
            </button>
          </form>
        </section>
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">Minha senha</h2>
          </div>
          <form className="card-body compact-form" onSubmit={changePassword}>
            <input
              className="input"
              name="currentPassword"
              type="password"
              placeholder="Senha atual"
              required
            />
            <input
              className="input"
              name="newPassword"
              type="password"
              minLength={6}
              placeholder="Nova senha"
              required
            />
            <button className="button button-primary" disabled={savingPassword}>
              <Save size={15} /> {savingPassword ? "Salvando..." : "Alterar senha"}
            </button>
          </form>
          <div className="danger-zone">
            <b>Restaurar dados</b>
            <p>Apaga vendas, clientes e ajustes de estoque. Usuários são mantidos.</p>
            <button
              className="button button-danger"
              onClick={async () => {
                if (!confirm("Apagar os dados e restaurar os produtos iniciais?")) return;
                try {
                  await resetDemo();
                  toast.success("Dados restaurados");
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Falha ao restaurar");
                }
              }}
            >
              <RefreshCw size={15} /> Restaurar
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}
