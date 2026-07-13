"use client";

import { useState } from "react";
import {
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  ShoppingBasket,
  Users,
} from "lucide-react";
import { toast } from "sonner";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("admin@ejc.com");
  const [password, setPassword] = useState("123456");
  const [loading, setLoading] = useState(false);

  const login = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const body = (await response.json()) as {
        error?: string;
        user?: { role: "admin" | "seller" };
      };
      if (!response.ok || !body.user) {
        toast.error(body.error || "E-mail ou senha inválidos.");
        return;
      }
      window.location.assign(
        body.user.role === "admin" ? "/painel" : "/vendas/nova",
      );
    } catch {
      toast.error("Não foi possível acessar o servidor.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="brand">
          <div className="brand-mark">
            <ShoppingBasket size={21} />
          </div>
          <div className="brand-title">
            Mini Mercado
            <span className="brand-subtitle">
              Encontro de Jovens com Cristo
            </span>
          </div>
        </div>
        <div className="login-copy">
          <h1>
            Vender ficou
            <br />
            mais simples.
          </h1>
          <p>
            Um ponto de venda rápido, confiável e feito para a correria do
            encontro. Estoque, vendas e fiados no mesmo lugar.
          </p>
        </div>
        <div className="login-proof">
          <span>
            <ShieldCheck size={17} /> Dados protegidos
          </span>
          <span>
            <Users size={17} /> Vários vendedores
          </span>
          <span>
            <LockKeyhole size={17} /> Acesso seguro
          </span>
        </div>
      </section>
      <section className="login-panel">
        <form className="login-box" onSubmit={login}>
          <h2>Bem-vindo de volta</h2>
          <p>Entre com seus dados para acessar o sistema.</p>
          <div className="field">
            <label className="label">E-mail</label>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label className="label">Senha</label>
            <div style={{ position: "relative" }}>
              <input
                className="input"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label="Mostrar senha"
                style={{
                  position: "absolute",
                  right: 12,
                  top: 13,
                  border: 0,
                  background: "none",
                  color: "#748078",
                }}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>
          <button
            className="button button-primary button-lg"
            style={{ width: "100%", marginTop: 8 }}
            disabled={loading}
          >
            {loading ? "Entrando..." : "Entrar no sistema"}
          </button>
          <div className="demo-note">
            <strong>Primeiro acesso</strong>
            <br />
            Administrador: <b>admin@ejc.com</b>
            <br />
            Senha inicial: <b>123456</b>
          </div>
        </form>
      </section>
    </main>
  );
}
