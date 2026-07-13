import { NextResponse, type NextRequest } from "next/server";

const protectedPaths = [
  "/painel",
  "/vendas",
  "/estoque",
  "/fiados",
  "/clientes",
  "/relatorios",
  "/usuarios",
  "/caixa",
  "/configuracoes",
];

export function middleware(request: NextRequest) {
  const protectedPath = protectedPaths.some((path) =>
    request.nextUrl.pathname.startsWith(path),
  );
  if (protectedPath && !request.cookies.has("ejc_session"))
    return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/painel/:path*",
    "/vendas/:path*",
    "/estoque/:path*",
    "/fiados/:path*",
    "/clientes/:path*",
    "/relatorios/:path*",
    "/usuarios/:path*",
    "/caixa/:path*",
    "/configuracoes/:path*",
  ],
};
