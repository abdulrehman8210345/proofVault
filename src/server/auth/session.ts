import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { SIGN_IN_PATH } from "@/lib/constants";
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

export async function requireUserOrRedirect() {
  const user = await getOptionalUser();
  if (!user) redirect(SIGN_IN_PATH);
  return user;
}
