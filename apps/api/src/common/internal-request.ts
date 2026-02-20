import { UnauthorizedException } from "@nestjs/common";

type HeaderSource = {
  headers?: Record<string, string | string[] | undefined>;
  get?: (name: string) => string | undefined;
};

function readHeader(source: HeaderSource, name: string): string | undefined {
  const direct = source.get?.(name);
  if (direct) return direct;

  const raw = source.headers?.[name] ?? source.headers?.[name.toLowerCase()];
  if (Array.isArray(raw)) return raw[0];
  return raw;
}

export function assertInternalApiRequest(request: HeaderSource) {
  const expected = process.env.INTERNAL_API_KEY;
  if (!expected) {
    throw new UnauthorizedException("서버 내부 인증키가 설정되지 않았습니다.");
  }

  const received = readHeader(request, "x-internal-api-key");
  if (!received || received !== expected) {
    throw new UnauthorizedException("내부 API 인증에 실패했습니다.");
  }
}

