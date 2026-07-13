"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/page-heading";

interface UserRow {
  id?: string;
  name: string;
  email: string;
  role: "Administrador" | "Vendedor";
  active: boolean;
  createdAt?: string;
}
export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const loadUsers = useCallback(async () => {
    const response = await fetch("/api/admin/users");
    if (!response.ok) throw new Error("Não foi possível carregar os usuários");
    const body = await response.json();
    setUsers(
      body.users.map(
        (user: {
          id: string;
          name: string;
          email: string;
          role: "admin" | "seller";
          active: boolean;
          createdAt: string;
        }) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role === "admin" ? "Administrador" : "Vendedor",
          active: user.active,
          createdAt: user.createdAt,
        }),
      ),
    );
  }, []);
  useEffect(() => {
    void loadUsers().catch(() => toast.error("Falha ao carregar usuários"));
  }, [loadUsers]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    const data = new FormData(event.currentTarget);
    const user = {
      name: String(data.get("name")).trim(),
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
    };
    try {
      const response = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(user),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error);
      await loadUsers();
      toast.success("Vendedor cadastrado");
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Não foi possível cadastrar",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page">
      <PageHeading
        title="Usuários"
        description="Gerencie administradores e vendedores do sistema."
        action={
          <button
            className="button button-primary"
            onClick={() => setOpen(true)}
          >
            <Plus size={16} /> Novo vendedor
          </button>
        }
      />
      <div className="card">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Usuário</th>
                <th>E-mail</th>
                <th>Perfil</th>
                <th>Status</th>
                <th>Criado em</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id ?? user.email}>
                  <td>
                    <div
                      style={{ display: "flex", alignItems: "center", gap: 9 }}
                    >
                      <div
                        className="avatar"
                        style={{ width: 31, height: 31, fontSize: 11 }}
                      >
                        {user.name
                          .split(" ")
                          .map((part) => part[0])
                          .slice(0, 2)}
                      </div>
                      <b>{user.name}</b>
                    </div>
                  </td>
                  <td>{user.email}</td>
                  <td>
                    <span
                      className={`badge ${user.role === "Administrador" ? "info" : ""}`}
                    >
                      {user.role === "Administrador" ? (
                        <ShieldCheck size={11} />
                      ) : (
                        <UserRound size={11} />
                      )}
                      {user.role}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${user.active ? "success" : ""}`}>
                      {user.active ? "Ativo" : "Inativo"}
                    </span>
                  </td>
                  <td className="text-muted">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString("pt-BR")
                      : "Demonstração"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {open && (
        <div className="modal-backdrop">
          <form className="modal" onSubmit={submit}>
            <div className="modal-head">
              <h2 className="card-title">Novo vendedor</h2>
              <button
                type="button"
                className="icon-button"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="modal-content">
              <div className="field" style={{ marginBottom: 13 }}>
                <label className="label">Nome completo</label>
                <input name="name" className="input" required />
              </div>
              <div className="field">
                <label className="label">E-mail</label>
                <input name="email" className="input" type="email" required />
              </div>
              <div className="field" style={{ marginTop: 13 }}>
                <label className="label">Senha inicial</label>
                <input
                  name="password"
                  className="input"
                  type="password"
                  minLength={6}
                  required
                />
              </div>
            </div>
            <div className="modal-actions">
              <button
                type="button"
                className="button button-secondary"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </button>
              <button className="button button-primary" disabled={loading}>
                {loading ? "Salvando..." : "Cadastrar vendedor"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
