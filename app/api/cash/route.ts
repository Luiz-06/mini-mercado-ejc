import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { readDatabase, updateDatabase } from "@/lib/database";

export async function GET() {
  const user = await getSessionUser();
  if (!user)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const database = await readDatabase();
  const session = database.cashSessions.find(
    (item) => item.userId === user.id && !item.closedAt,
  );
  return NextResponse.json({ session: session ?? null });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    action?: "open" | "close";
    amount?: number;
  } | null;
  const amount = Number(body?.amount);
  if (!body?.action || !Number.isFinite(amount) || amount < 0)
    return NextResponse.json({ error: "Valor inválido" }, { status: 400 });

  try {
    const session = await updateDatabase((database) => {
      const open = database.cashSessions.find(
        (item) => item.userId === user.id && !item.closedAt,
      );
      if (body.action === "open") {
        if (open) throw new Error("Já existe um caixa aberto");
        const created = {
          id: randomUUID(),
          userId: user.id,
          operator: user.name,
          openedAt: new Date().toISOString(),
          openingAmount: amount,
        };
        database.cashSessions.unshift(created);
        return created;
      }
      if (!open) throw new Error("Não existe caixa aberto");
      open.closedAt = new Date().toISOString();
      open.closingAmount = amount;
      return null;
    });
    return NextResponse.json({ session });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Falha no caixa" },
      { status: 400 },
    );
  }
}
