import "server-only";

import {
  createHmac,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import type { Role, User } from "@/lib/types";
import { readDatabase } from "@/lib/database";

const scrypt = promisify(scryptCallback);
export const SESSION_COOKIE = "ejc_session";
const sessionDuration = 60 * 60 * 12;

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

function sessionSecret() {
  return process.env.SESSION_SECRET || "troque-esta-chave-em-producao";
}

function signature(payload: string) {
  return createHmac("sha256", sessionSecret()).update(payload).digest("base64url");
}

export function createSessionToken(user: User) {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      expiresAt: Date.now() + sessionDuration * 1000,
    }),
  ).toString("base64url");
  return `${payload}.${signature(payload)}`;
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const [payload, receivedSignature] = token.split(".");
  if (!payload || !receivedSignature) return null;
  const expectedSignature = signature(payload);
  if (
    receivedSignature.length !== expectedSignature.length ||
    !timingSafeEqual(
      Buffer.from(receivedSignature),
      Buffer.from(expectedSignature),
    )
  )
    return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as
      SessionUser & { expiresAt: number };
    if (parsed.expiresAt < Date.now()) return null;
    const database = await readDatabase();
    const user = database.users.find(
      (item) => item.id === parsed.id && item.active,
    );
    return user
      ? { id: user.id, name: user.name, email: user.email, role: user.role }
      : null;
  } catch {
    return null;
  }
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [salt, storedHash] = stored.split(":");
  if (!salt || !storedHash) return false;
  const hash = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(storedHash, "hex");
  return hash.length === expected.length && timingSafeEqual(hash, expected);
}
