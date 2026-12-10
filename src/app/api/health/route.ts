import fs from "fs";
import path from "path";
import { NextResponse } from "next/server";

/**
 * Lightweight deploy probe (no secrets). Confirms Vercel env + seed DB packaging.
 */
export async function GET() {
  const seedPath = path.join(process.cwd(), "prisma", "seed.db");
  let seedDbPresent = false;
  try {
    seedDbPresent = fs.existsSync(seedPath) && fs.statSync(seedPath).size > 0;
  } catch {
    seedDbPresent = false;
  }

  let tmpDbPresent = false;
  try {
    tmpDbPresent = fs.existsSync("/tmp/ajaia-docs.db") && fs.statSync("/tmp/ajaia-docs.db").size > 0;
  } catch {
    tmpDbPresent = false;
  }

  const sessionSecretSet = Boolean(process.env.SESSION_SECRET?.trim());
  const onVercel = Boolean(process.env.VERCEL);

  return NextResponse.json({
    ok: sessionSecretSet && (seedDbPresent || tmpDbPresent || !onVercel),
    vercel: onVercel,
    sessionSecretSet,
    seedDbPresent,
    tmpDbPresent,
  });
}
