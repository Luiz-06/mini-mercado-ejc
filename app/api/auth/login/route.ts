import { NextResponse } from "next/server";
import { createSessionToken, SESSION_COOKIE, verifyPassword } from "@/lib/auth";
import { readDatabase } from "@/lib/database";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    email?: string;
    password?: string;
  } | null;
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password ?? "";
  if (!email || !password)
    return NextResponse.json(
      { error: "Informe e-mail e senha" },
      { status: 400 },
    );

  const database = await readDatabase();
  const user = database.users.find(
    (item) => item.email.toLowerCase() === email && item.active,
  );
  if (!user || !(await verifyPassword(password, user.passwordHash)))
    return NextResponse.json(
      { error: "E-mail ou senha inválidos" },
      { status: 401 },
    );

  const response = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
  const forwardedProtocol = request.headers.get("x-forwarded-proto");
  const usesHttps = forwardedProtocol
    ? forwardedProtocol === "https"
    : new URL(request.url).protocol === "https:";
  response.cookies.set(SESSION_COOKIE, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: usesHttps,
    path: "/",
    maxAge: 60 * 60 * 12,
  });
  return response;
}
