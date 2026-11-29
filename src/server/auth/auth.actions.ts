"use server";

import { DEFAULT_SIGNED_IN_PATH, SIGN_IN_PATH } from "@/lib/constants";

import { signIn, signOut } from "./auth";

export async function signInWithGoogleAction(): Promise<void> {
  await signIn("google", { redirectTo: DEFAULT_SIGNED_IN_PATH });
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: SIGN_IN_PATH });
}
