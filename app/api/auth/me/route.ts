import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { HttpError, route } from "@/lib/http";
import { publicUser } from "@/lib/serialize";

export const GET = route(async () => {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, "AUTH_REQUIRED", "Please sign in.");
  return NextResponse.json(publicUser(user));
});
