import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  createSessionCookie,
  hashPassword,
  sessionCookieOptions,
} from "@/lib/auth";
import { prisma } from "@/lib/db";
import { HttpError, readJson, route } from "@/lib/http";
import { registerSchema } from "@/lib/schemas";
import { publicUser } from "@/lib/serialize";

export const POST = route(async (req) => {
  const data = registerSchema.parse(await readJson(req));
  const email = data.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new HttpError(409, "EMAIL_TAKEN", "That email is already registered.");
  }

  let user;
  try {
    user = await prisma.user.create({
      data: {
        email,
        name: data.name,
        passwordHash: await hashPassword(data.password),
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "EMAIL_TAKEN", "That email is already registered.");
    }
    throw err;
  }

  const res = NextResponse.json(publicUser(user), { status: 201 });
  res.cookies.set(
    SESSION_COOKIE,
    await createSessionCookie(user.id),
    sessionCookieOptions(req),
  );
  return res;
});
