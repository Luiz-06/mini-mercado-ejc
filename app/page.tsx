"use client";

import { useState } from "react";
import { Eye, EyeOff, ShoppingBasket } from "lucide-react";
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
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error || "E-mail ou senha inválidos");
      window.location.assign("/vendas/nova");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao entrar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-simple">
      <form className="login-card card" onSubmit={login}>
        <div className="login-logo">
          <ShoppingBasket size={24} />
        </div>
        <h1>Mini Mercado</h1>
        <p>Entre para vender.</p>
        <div className="field">
          <label className="label">E-mail</label>
          <input
            className="input"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoFocus
          />
        </div>
        <div className="field">
          <label className="label">Senha</label>
          <div style={{ position: "relative" }}>
            <input
              className="input"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword((value) => !value)}
              aria-label="Mostrar senha"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
        <button className="button button-primary button-lg" disabled={loading}>
          {loading ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </main>
  );
}
