import { NextResponse, type NextRequest } from "next/server";

const protectedPaths = [
  "/vendas",
  "/estoque",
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
    "/vendas/:path*",
    "/estoque/:path*",
    "/configuracoes/:path*",
  ],
};
