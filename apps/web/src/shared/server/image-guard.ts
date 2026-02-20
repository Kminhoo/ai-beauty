const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);

const BASE64_RE = /^data:(.+);base64,(.+)$/;

function estimateDecodedBytes(base64: string): number {
  const cleaned = base64.replace(/=+$/, "");
  return Math.floor((cleaned.length * 3) / 4);
}

export function parseAndValidateDataUrl(
  input: string,
  options: { maxBytes: number },
): { mimeType: string; data: string } | null {
  const match = input.match(BASE64_RE);
  if (!match) return null;

  const mimeType = match[1].toLowerCase();
  const data = match[2];
  if (!ALLOWED_IMAGE_MIME.has(mimeType)) return null;

  if (estimateDecodedBytes(data) > options.maxBytes) {
    throw new Error(`이미지 용량 제한(${Math.round(options.maxBytes / 1024 / 1024)}MB)을 초과했습니다.`);
  }

  return { mimeType, data };
}

