import { config } from "dotenv";
import { defineConfig, env } from "prisma/config";

// The Prisma CLI runs outside Next.js, so it does not load .env.local by itself.
config({ path: ".env.local" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations use the DIRECT connection (not the pooled one).
    url: env("DIRECT_URL"),
  },
});
