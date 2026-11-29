import { timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { buildCmsContentSnapshot } from "@/content/cms-snapshot-builder";
import { createContentRepository } from "@/content/content-repository";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function secretsMatch(expected: string, actual: string | null): boolean {
  if (!actual) {
    return false;
  }

  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(actual);

  return expectedBuffer.length === actualBuffer.length && timingSafeEqual(expectedBuffer, actualBuffer);
}

export async function GET(request: Request) {
  const secret = process.env.CMS_SNAPSHOT_SECRET;

  if (!secret || !secretsMatch(secret, request.headers.get("x-cms-snapshot-secret"))) {
    return new Response(null, { status: 404 });
  }

  try {
    const snapshot = await buildCmsContentSnapshot(
      createContentRepository({ fallback: false }),
    );

    return NextResponse.json(snapshot, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json(
      { error: "CMS snapshot could not be generated." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}

