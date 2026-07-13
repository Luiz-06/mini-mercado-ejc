import { NextResponse } from "next/server";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { readDatabase, updateDatabase } from "@/lib/database";

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const body = (await request.json().catch(() => null)) as {
    currentPassword?: string;
    newPassword?: string;
  } | null;
  if (!body?.currentPassword || (body.newPassword?.length ?? 0) < 6)
    return NextResponse.json(
      { error: "A nova senha deve ter pelo menos 6 caracteres" },
      { status: 400 },
    );
  const database = await readDatabase();
  const user = database.users.find((item) => item.id === session.id);
  if (!user || !(await verifyPassword(body.currentPassword, user.passwordHash)))
    return NextResponse.json({ error: "Senha atual incorreta" }, { status: 400 });
  const passwordHash = await hashPassword(body.newPassword!);
  await updateDatabase((current) => {
    const storedUser = current.users.find((item) => item.id === session.id);
    if (!storedUser) throw new Error("Usuário não encontrado");
    storedUser.passwordHash = passwordHash;
  });
  return NextResponse.json({ ok: true });
}
