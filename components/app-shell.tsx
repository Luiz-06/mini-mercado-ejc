"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LogOut,
  Menu,
  Package,
  ReceiptText,
  Settings,
  ShoppingBasket,
  ShoppingCart,
  X,
} from "lucide-react";
import { useStore } from "@/components/providers/store-provider";
import type { Role } from "@/lib/types";

const mainLinks = [
  { href: "/vendas/nova", label: "Vender", icon: ShoppingCart },
  { href: "/vendas", label: "Vendas", icon: ReceiptText },
  { href: "/estoque", label: "Produtos", icon: Package },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { seller } = useStore();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<Role>("seller");

  useEffect(() => setOpen(false), [pathname]);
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
    if (role === "seller" && pathname.startsWith("/configuracoes"))
      router.replace("/vendas/nova");
  }, [role, pathname, router]);

  const active = (href: string) =>
    href === "/vendas" ? pathname === href : pathname.startsWith(href);
  const currentTitle =
    mainLinks.find((link) => active(link.href))?.label ??
    (pathname.startsWith("/configuracoes") ? "Ajustes" : "Mini Mercado");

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
          <div className="brand-title">Mini Mercado</div>
          <button
            className="button-ghost sidebar-close"
            onClick={() => setOpen(false)}
            aria-label="Fechar menu"
            style={{ marginLeft: "auto", border: 0, color: "white" }}
          >
            <X size={19} />
          </button>
        </div>
        <nav className="nav">
          {mainLinks.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={`nav-link ${active(href) ? "active" : ""}`}
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
          {role === "admin" && (
            <Link
              href="/configuracoes"
              className={`nav-link ${active("/configuracoes") ? "active" : ""}`}
            >
              <Settings size={18} />
              Ajustes
            </Link>
          )}
        </nav>
      </aside>
      <div className="main-area">
        <header className="topbar">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button
              className="icon-button mobile-menu"
              onClick={() => setOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu size={20} />
            </button>
            <span className="topbar-title">{currentTitle}</span>
          </div>
          <div className="top-actions">
            <span className="text-muted hide-mobile" style={{ fontSize: 12 }}>
              {seller}
            </span>
            <button
              className="icon-button"
              onClick={async () => {
                await fetch("/api/auth/session", { method: "DELETE" });
                window.location.assign("/");
              }}
              aria-label="Sair"
              title="Sair"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        {children}
      </div>
    </div>
  );
}
