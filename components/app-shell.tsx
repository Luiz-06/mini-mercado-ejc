"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Moon,
  Package,
  ReceiptText,
  Settings,
  ShoppingBasket,
  ShoppingCart,
  Sun,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/store-provider";
import type { Role } from "@/lib/types";

const links = [
  { href: "/painel", label: "Visão geral", icon: LayoutDashboard },
  { href: "/vendas/nova", label: "Nova venda", icon: ShoppingCart },
  { href: "/vendas", label: "Vendas", icon: ReceiptText },
  { href: "/estoque", label: "Produtos e estoque", icon: Package },
  { href: "/caixa", label: "Meu caixa", icon: CircleDollarSign },
  { href: "/fiados", label: "Fiados", icon: WalletCards },
  { href: "/clientes", label: "Clientes", icon: Users },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3 },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { debts, seller } = useStore();
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [role, setRole] = useState<Role>("seller");
  const openDebts = debts.filter((d) => d.status === "open").length;
  useEffect(() => {
    setOpen(false);
  }, [pathname]);
  useEffect(() => {
    fetch("/api/auth/session", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return router.replace("/");
        const body = (await response.json()) as { user: { role: Role } };
        setRole(body.user.role);
      })
      .catch(() => router.replace("/"));
  }, [router]);
  useEffect(() => {
    if (
      role === "seller" &&
      [
        "/painel",
        "/fiados",
        "/clientes",
        "/relatorios",
        "/usuarios",
        "/configuracoes",
      ].some((path) => pathname.startsWith(path))
    )
      router.replace("/vendas/nova");
  }, [role, pathname, router]);
  const toggleTheme = () => {
    document.documentElement.classList.toggle("dark");
    setDark((value) => !value);
  };
  const active = (href: string) =>
    href === "/painel" ? pathname === href : pathname.startsWith(href);
  return (
    <div className="app-shell">
      {open && (
        <div className="sidebar-overlay" onClick={() => setOpen(false)} />
      )}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">
            <ShoppingBasket size={21} />
          </div>
          <div className="brand-title">
            Mini Mercado
            <span className="brand-subtitle">EJC • Sistema de vendas</span>
          </div>
          <button
            className="button-ghost"
            onClick={() => setOpen(false)}
            style={{ marginLeft: "auto", border: 0, color: "white" }}
          >
            <X size={19} />
          </button>
        </div>
        <nav className="nav">
          <div className="nav-label">MENU</div>
          {links
            .filter(
              ({ href }) =>
                role === "admin" ||
                !["/painel", "/fiados", "/clientes", "/relatorios"].includes(
                  href,
                ),
            )
            .map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={`nav-link ${active(href) ? "active" : ""}`}
              >
                <Icon size={17} />
                {label}
                {label === "Fiados" && openDebts > 0 && (
                  <span
                    style={{
                      marginLeft: "auto",
                      background: "#e8a13a",
                      color: "#2b1b05",
                      padding: "2px 6px",
                      borderRadius: 9,
                      fontSize: 9,
                    }}
                  >
                    {openDebts}
                  </span>
                )}
              </Link>
            ))}
          {role === "admin" && (
            <>
              <div className="nav-label">GESTÃO</div>
              <Link
                href="/usuarios"
                className={`nav-link ${active("/usuarios") ? "active" : ""}`}
              >
                <UserRound size={17} />
                Usuários
              </Link>
              <Link
                href="/configuracoes"
                className={`nav-link ${active("/configuracoes") ? "active" : ""}`}
              >
                <Settings size={17} />
                Configurações
              </Link>
            </>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-chip">
            <div className="avatar">
              {seller
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <div className="user-name">{seller}</div>
              <div className="user-role">
                {role === "admin" ? "Administrador" : "Vendedor"}
              </div>
            </div>
            <ChevronDown size={15} style={{ marginLeft: "auto" }} />
          </div>
        </div>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              className="icon-button mobile-menu"
              onClick={() => setOpen(true)}
            >
              <Menu size={20} />
            </button>
            <span className="topbar-title">
              {links.find((l) => active(l.href))?.label ?? "Mini Mercado"}
            </span>
          </div>
          <div className="top-actions">
            <span className="badge success hide-mobile">
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: 9,
                  background: "currentColor",
                }}
              />{" "}
              Sistema online
            </span>
            <button
              className="icon-button"
              onClick={toggleTheme}
              aria-label="Alternar tema"
            >
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button className="icon-button" aria-label="Notificações">
              <Bell size={18} />
            </button>
            <button
              className="icon-button"
              onClick={async () => {
                await fetch("/api/auth/session", { method: "DELETE" });
                window.location.assign("/");
              }}
              aria-label="Sair"
            >
              <ClipboardList size={18} />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
