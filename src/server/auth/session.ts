import "server-only";

import { cache } from "react";

import { UnauthenticatedError } from "@/server/errors";

import { auth } from "./auth";

export const getOptionalUser = cache(async () => {
  const session = await auth();
  return session?.user ?? null;
});

export async function requireUser() {
  const user = await getOptionalUser();
  if (!user) throw new UnauthenticatedError();
  return user;
}
