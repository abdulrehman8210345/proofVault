import NextAuth from "next-auth";

import { authConfig } from "@/server/auth/auth.config";

export const { auth: proxy } = NextAuth(authConfig);

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
