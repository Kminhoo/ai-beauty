export function getInternalApiHeaders(): Record<string, string> {
  const key = process.env.INTERNAL_API_KEY;
  if (!key) {
    throw new Error("INTERNAL_API_KEY가 설정되지 않았습니다.");
  }

  return {
    "x-internal-api-key": key,
  };
}

