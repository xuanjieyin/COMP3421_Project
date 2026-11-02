import { cache } from "react";
import type { Role } from "@prisma/client";
import { HttpError } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { readSessionUserId } from "@/lib/session";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
  score: number | null;
  scoreCount: number;
};

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const userId = readSessionUserId();
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      score: true,
      scoreCount: true,
      suspended: true,
    },
  });

  if (!user || user.suspended) return null;

  const { suspended: _suspended, ...sessionUser } = user;
  return sessionUser;
});

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "Sign in with your PolyU account first.");
  return user;
}

export async function requireModerator(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "MODERATOR") {
    throw new HttpError(403, "Only a student moderator can do that.");
  }
  return user;
}
