import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/painel", destination: "/vendas/nova", permanent: false },
      { source: "/caixa", destination: "/vendas", permanent: false },
      { source: "/clientes", destination: "/vendas", permanent: false },
      { source: "/fiados", destination: "/vendas", permanent: false },
      { source: "/relatorios", destination: "/vendas", permanent: false },
      { source: "/usuarios", destination: "/configuracoes", permanent: false },
    ];
  },
};

export default nextConfig;
