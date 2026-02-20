import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getInternalApiHeaders } from "@/shared/server/internal-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

export async function GET() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const response = await fetch(`${API_BASE_URL}/skin-profile/${userId}`, {
    method: "GET",
    headers: getInternalApiHeaders(),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    return NextResponse.json(
      { error: payload?.message ?? payload?.error ?? "저장된 피부 분석 데이터가 없습니다." },
      { status: response.status },
    );
  }
  return NextResponse.json({ profile: payload });
}

export async function POST(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { payload?: unknown } | null;
  if (!body || typeof body.payload === "undefined") {
    return NextResponse.json({ error: "payload가 필요합니다." }, { status: 400 });
  }

  const response = await fetch(`${API_BASE_URL}/skin-profile/upsert`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...getInternalApiHeaders(),
    },
    body: JSON.stringify({
      userId,
      payload: body.payload,
    }),
    cache: "no-store",
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    return NextResponse.json(
      { error: payload?.message ?? payload?.error ?? "피부 분석 데이터 저장에 실패했습니다." },
      { status: response.status },
    );
  }
  return NextResponse.json({ ok: true });
}
