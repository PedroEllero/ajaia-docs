import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Resolve seed.db candidates. NFT / output tracing often misses dynamic
 * path.join(...); keep a literal "prisma/seed.db" segment for the tracer,
 * and also try absolute layouts Vercel may use.
 */
function findSeedDatabase(): string | null {
  const candidates = [
    path.join(process.cwd(), "prisma", "seed.db"),
    path.join(process.cwd(), "prisma/seed.db"),
    path.resolve("prisma/seed.db"),
    path.join(__dirname, "..", "..", "prisma", "seed.db"),
    path.join(__dirname, "..", "..", "..", "prisma", "seed.db"),
  ];
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).size > 0) {
        return candidate;
      }
    } catch {
      // try next
    }
  }
  return null;
}

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL;
  const isVercel = Boolean(process.env.VERCEL);

  if (!isVercel) {
    return configured || "file:./dev.db";
  }

  // On Vercel, filesystem is read-only except /tmp. Copy bundled seed DB once per instance.
  const tmpDb = "/tmp/ajaia-docs.db";

  if (!fs.existsSync(tmpDb) || fs.statSync(tmpDb).size === 0) {
    const seedDb = findSeedDatabase();
    if (!seedDb) {
      console.error(
        "[prisma] seed.db missing from serverless bundle. Check outputFileTracingIncludes.",
      );
      throw new Error("Demo database (prisma/seed.db) is not available in this deployment.");
    }
    fs.copyFileSync(seedDb, tmpDb);
    console.info(`[prisma] copied seed database from ${seedDb} → ${tmpDb}`);
  }

  // Absolute file URL for SQLite on Linux.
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
