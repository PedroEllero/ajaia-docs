import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { rejectIfDisallowedOrigin } from "@/lib/request-origin";

export async function POST(request: Request) {
  const originBlock = rejectIfDisallowedOrigin(request);
  if (originBlock) return originBlock;

  await destroySession();
  return NextResponse.json({ ok: true });
}
