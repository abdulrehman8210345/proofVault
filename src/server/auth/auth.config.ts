import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";

import { env } from "@/env";
import {
  DEFAULT_SIGNED_IN_PATH,
  PROTECTED_PATH_PREFIXES,
  SIGN_IN_PATH,
} from "@/lib/constants";

export const authConfig = {
  providers: [
    Google({
      clientId: env.AUTH_GOOGLE_ID,
      clientSecret: env.AUTH_GOOGLE_SECRET,
    }),
  ],
  session: { strategy: "jwt" },
  pages: { signIn: SIGN_IN_PATH },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isSignedIn = Boolean(auth?.user);
      const { pathname } = nextUrl;

      const isProtected = PROTECTED_PATH_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
      );
      if (isProtected) return isSignedIn;

      if (isSignedIn && pathname === SIGN_IN_PATH) {
        return Response.redirect(new URL(DEFAULT_SIGNED_IN_PATH, nextUrl));
      }

      return true;
    },
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
} satisfies NextAuthConfig;
