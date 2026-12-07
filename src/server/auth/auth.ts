import "server-only";

import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";

import { prisma } from "@/server/db/client";
import { inngest } from "@/server/inngest/client";
import { userCreated } from "@/server/inngest/events";
import { createLogger } from "@/server/logger";

import { authConfig } from "./auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  events: {
    async createUser({ user }) {
      if (!user.id) return;

      try {
        await inngest.send(userCreated.create({ userId: user.id }));
      } catch (error) {
        createLogger({ module: "auth", userId: user.id }).error(
          { err: error, event: "auth.welcome_not_queued" },
          "Could not queue the welcome email",
        );
      }
    },
  },
});
