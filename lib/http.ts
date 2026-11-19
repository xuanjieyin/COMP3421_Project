import { NextResponse } from "next/server";
import { ZodError } from "zod";

/** Error with an HTTP status; route() converts it into a JSON response. */
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

export function jsonError(status: number, code: string, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/**
 * Wraps a route handler: every failure becomes { error: { code, message } }.
 */
export function route(fn: (req: Request, ctx: any) => Promise<NextResponse>) {
  return async (req: Request, ctx: any): Promise<NextResponse> => {
    try {
      return await fn(req, ctx);
    } catch (err) {
      if (err instanceof HttpError) {
        return jsonError(err.status, err.code, err.message);
      }
      if (err instanceof ZodError) {
        return NextResponse.json(
          {
            error: {
              code: "INVALID_INPUT",
              message: "Some fields are invalid.",
              fields: err.issues.map((i) => ({
                path: i.path.join("."),
                message: i.message,
              })),
            },
          },
          { status: 400 },
        );
      }
      console.error("[api] unexpected error", err);
      return jsonError(500, "INTERNAL", "Something went wrong.");
    }
  };
}

export async function readJson<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new HttpError(400, "INVALID_JSON", "Body must be valid JSON.");
  }
}
