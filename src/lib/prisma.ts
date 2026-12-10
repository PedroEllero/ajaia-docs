import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** Bundled demo DB — path must stay statically scoped for Turbopack file tracing. */
const SEED_RELATIVE = path.join("prisma", "seed.db");

function seedDatabasePath(): string {
  return path.join(process.cwd(), SEED_RELATIVE);
}

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL;
  const isVercel = Boolean(process.env.VERCEL);

  if (!isVercel) {
    return configured || "file:./dev.db";
  }

  // On Vercel, filesystem is read-only except /tmp. Copy bundled seed DB once per instance.
  const tmpDb = "/tmp/ajaia-docs.db";
  const seedDb = seedDatabasePath();

  const tmpMissingOrEmpty =
    !fs.existsSync(/*turbopackIgnore: true*/ tmpDb) ||
    fs.statSync(/*turbopackIgnore: true*/ tmpDb).size === 0;

  if (tmpMissingOrEmpty) {
    const seedOk =
      fs.existsSync(/*turbopackIgnore: true*/ seedDb) &&
      fs.statSync(/*turbopackIgnore: true*/ seedDb).size > 0;
    if (!seedOk) {
      console.error(
        "[prisma] seed.db missing from serverless bundle. Check outputFileTracingIncludes.",
      );
      throw new Error("Demo database (prisma/seed.db) is not available in this deployment.");
    }
    fs.copyFileSync(/*turbopackIgnore: true*/ seedDb, /*turbopackIgnore: true*/ tmpDb);
    console.info(`[prisma] copied seed database from ${seedDb} → ${tmpDb}`);
  }

  return `file:${tmpDb}`;
}

process.env.DATABASE_URL = resolveDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
