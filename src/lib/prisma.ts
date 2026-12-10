import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function resolveDatabaseUrl(): string {
  const configured = process.env.DATABASE_URL;
  const isVercel = Boolean(process.env.VERCEL);

  if (!isVercel) {
    return configured || "file:./dev.db";
  }

  // On Vercel, copy a bundled seed DB into /tmp (writable, ephemeral).
  const tmpDb = "/tmp/ajaia-docs.db";
  const seedDb = path.join(process.cwd(), "prisma", "seed.db");

  if (!fs.existsSync(tmpDb) && fs.existsSync(seedDb)) {
    fs.copyFileSync(seedDb, tmpDb);
  } else if (!fs.existsSync(tmpDb)) {
    // Fallback empty file; seed script should have produced seed.db for demos.
    fs.writeFileSync(tmpDb, "");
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
