import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { getUserById } from "../db";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"] & { session?: { userId?: number | null } };
  res: CreateExpressContextOptions["res"];
  user: User | null;
  session: { userId?: number | null } | undefined;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  const req = opts.req as any;
  let user: User | null = null;

  if (req.session?.userId) {
    const foundUser = await getUserById(req.session.userId);
    user = foundUser ?? null;
  }

  return {
    req: opts.req as any,
    res: opts.res,
    user,
    session: req.session,
  };
}
