import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getInternalApiHeaders } from "@/shared/server/internal-api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://localhost:4000/api";

export async function PATCH(request: Request) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { name?: string } | null;
  const name = body?.name?.trim() ?? "";
  if (!name) {
    return NextResponse.json({ error: "이름을 입력해주세요." }, { status: 400 });
  }

  const response = await fetch(`${API_BASE_URL}/auth/users/${userId}/name`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      ...getInternalApiHeaders(),
    },
    body: JSON.stringify({ name }),
    cache: "no-store",
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    return NextResponse.json(
      { error: payload?.message ?? payload?.error ?? "이름 변경에 실패했습니다." },
      { status: response.status },
    );
  }

  return NextResponse.json({ ok: true, user: payload });
}
