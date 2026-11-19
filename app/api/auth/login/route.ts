import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  createSessionCookie,
  sessionCookieOptions,
  verifyPassword,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { loginSchema } from "@/lib/schemas";
import { publicUser } from "@/lib/serialize";

export const POST = route(async (req) => {
  const data = loginSchema.parse(await readJson(req));
  const user = await prisma.user.findUnique({
    where: { email: data.email.toLowerCase() },
  });

  // Same message for a missing user and a wrong password.
  if (!user || !(await verifyPassword(data.password, user.passwordHash))) {
    throw new HttpError(401, "BAD_CREDENTIALS", "Email or password is incorrect.");
  }
  if (user.suspendedAt) {
    throw new HttpError(403, "SUSPENDED", "This account is suspended.");
  }

  const res = NextResponse.json(publicUser(user));
  res.cookies.set(
    SESSION_COOKIE,
    await createSessionCookie(user.id),
    sessionCookieOptions(req),
  );
  return res;
});
