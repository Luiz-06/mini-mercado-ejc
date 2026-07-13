import { NextResponse } from "next/server";
import { getSessionUser, SESSION_COOKIE } from "@/lib/auth";

export async function GET() {
  const user = await getSessionUser();
  return user
    ? NextResponse.json({ user })
    : NextResponse.json({ error: "Não autenticado" }, { status: 401 });
}

export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, "", {
    expires: new Date(0),
    path: "/",
  });
  return response;
}
