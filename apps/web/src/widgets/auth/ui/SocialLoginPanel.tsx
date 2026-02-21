"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Button } from "@ai-avatar/ui";

const providers = [
  {
    id: "google",
    label: "Google로 계속하기",
    badge: "G",
    badgeClassName: "bg-white text-slate-800 border border-slate-200",
    buttonClassName:
      "border-slate-200/90 bg-white/92 hover:border-slate-300 hover:shadow-[0_20px_36px_-28px_rgba(15,23,42,0.35)]",
  },
  {
    id: "naver",
    label: "Naver로 계속하기",
    badge: "N",
    badgeClassName: "bg-[#03C75A] text-white",
    buttonClassName:
      "border-emerald-200/90 bg-emerald-50/72 hover:border-emerald-300 hover:shadow-[0_20px_36px_-28px_rgba(5,150,105,0.4)]",
  },
  {
    id: "kakao",
    label: "Kakao로 계속하기",
    badge: "K",
    badgeClassName: "bg-[#FEE500] text-[#181600]",
    buttonClassName:
      "border-amber-200/90 bg-amber-50/72 hover:border-amber-300 hover:shadow-[0_20px_36px_-28px_rgba(217,119,6,0.35)]",
  },
] as const;

export function SocialLoginPanel({ callbackUrl = "/services" }: { callbackUrl?: string }) {
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);

  return (
    <div className="mt-5 space-y-3">
      {providers.map((provider) => (
        <Button
          key={provider.id}
          type="button"
          disabled={pendingProvider !== null}
          onClick={() => {
            setPendingProvider(provider.id);
            void signIn(provider.id, {
              callbackUrl,
            }).finally(() => setPendingProvider(null));
          }}
          className={`group inline-flex h-12 w-full items-center justify-between rounded-2xl border px-4 text-sm font-semibold text-slate-800 shadow-[0_20px_40px_-32px_rgba(15,23,42,0.45)] transition-all duration-200 ease-out hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.995] disabled:cursor-not-allowed disabled:opacity-70 ${provider.buttonClassName}`}
        >
          <span className="inline-flex items-center gap-3">
            <span
              className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-black ${provider.badgeClassName}`}
            >
              {provider.badge}
            </span>
            {provider.label}
          </span>
          {pendingProvider === provider.id ? (
            <span className="text-xs font-medium text-slate-600">연결 중...</span>
          ) : null}
        </Button>
      ))}

      <p className="pt-1 text-center text-xs text-slate-500">
        로그인 시 개인정보처리방침 및 이용약관에 동의한 것으로 간주됩니다.
      </p>
    </div>
  );
}
