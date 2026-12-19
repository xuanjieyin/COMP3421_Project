import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { HttpError } from "./http";
import type { User } from "@prisma/client";

export const SESSION_COOKIE = "cs_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secretKey(): Uint8Array {
  const raw = process.env.SESSION_SECRET;
  if (!raw || raw.length < 16) {
    throw new HttpError(500, "NO_SECRET", "SESSION_SECRET is not configured.");
  }
  return new TextEncoder().encode(raw);
}

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string) =>
  bcrypt.compare(plain, hash);

/** Signed JWT kept in an httpOnly cookie; no session table. */
export async function createSessionCookie(userId: string): Promise<string> {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());
}

export async function readSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.uid === "string" ? payload.uid : null;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<User | null> {
  const uid = await readSessionUserId();
  if (!uid) return null;
  try {
    return await prisma.user.findUnique({ where: { id: uid } });
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "AUTH_REQUIRED", "Please sign in.");
  if (user.suspendedAt) {
    throw new HttpError(403, "SUSPENDED", "This account is suspended.");
  }
  return user;
}

export async function requireStudent(): Promise<User> {
  const user = await requireUser();
  if (user.role === "MODERATOR") {
    throw new HttpError(403, "MODERATOR_ACCOUNT", "Moderator accounts cannot buy or sell.");
  }
  return user;
}

export async function requireModerator(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "MODERATOR") {
    throw new HttpError(403, "FORBIDDEN", "Moderators only.");
  }
  return user;
}

/**
 * The Secure flag follows the request. `next start` runs with
 * NODE_ENV=production but is served over plain http, and a Secure cookie is
 * refused there. Vercel sends x-forwarded-proto: https.
 */
export function sessionCookieOptions(req: Request) {
  const forwarded = req.headers.get("x-forwarded-proto");
  const proto = forwarded
    ? forwarded.split(",")[0].trim()
    : req.url.startsWith("https://")
      ? "https"
      : "http";

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: proto === "https",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  };
}
