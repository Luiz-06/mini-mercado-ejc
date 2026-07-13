import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser, hashPassword } from "@/lib/auth";
import { readDatabase, updateDatabase } from "@/lib/database";

async function authorizeAdmin() {
  const user = await getSessionUser();
  return user?.role === "admin" ? user : null;
}

export async function GET() {
  if (!(await authorizeAdmin()))
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  const database = await readDatabase();
  return NextResponse.json({
    users: database.users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt,
    })),
  });
}

export async function POST(request: Request) {
  if (!(await authorizeAdmin()))
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  const body = (await request.json().catch(() => null)) as {
    name?: string;
    email?: string;
    password?: string;
  } | null;
  const name = body?.name?.trim();
  const email = body?.email?.trim().toLowerCase();
  const password = body?.password ?? "";
  if (
    !name ||
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    password.length < 6
  )
    return NextResponse.json(
      { error: "Informe nome, e-mail e uma senha com 6 caracteres" },
      { status: 400 },
    );

  try {
    const passwordHash = await hashPassword(password);
    const user = await updateDatabase((database) => {
      if (database.users.some((item) => item.email.toLowerCase() === email))
        throw new Error("Este e-mail já está cadastrado");
      const created = {
        id: randomUUID(),
        name,
        email,
        passwordHash,
        role: "seller" as const,
        active: true,
        createdAt: new Date().toISOString(),
      };
      database.users.push(created);
      return created;
    });
    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          active: user.active,
          createdAt: user.createdAt,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Falha ao cadastrar" },
      { status: 400 },
    );
  }
}
