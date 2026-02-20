import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { SocialLoginPanel } from "@/widgets/auth/ui/SocialLoginPanel";
import { buildPageMetadata } from "@/shared/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "로그인 / 회원가입",
  description: "Google, Naver, Kakao 소셜 계정으로 AuraLab에 로그인할 수 있습니다.",
  path: "/login",
  noIndex: true,
});

type LoginPageProps = {
  searchParams?: {
    callbackUrl?: string;
  };
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await auth();
  const callbackUrl =
    typeof searchParams?.callbackUrl === "string" &&
    searchParams.callbackUrl.startsWith("/")
      ? searchParams.callbackUrl
      : "/services";

  if (session?.user) {
    redirect(callbackUrl);
  }

  return (
    <main className="relative mx-auto flex min-h-screen w-full max-w-6xl items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
      <div className="pointer-events-none absolute -left-12 top-16 h-64 w-64 rounded-full bg-pink-200/70 blur-3xl" />
      <div className="pointer-events-none absolute right-0 top-8 h-72 w-72 rounded-full bg-rose-100/80 blur-3xl" />
      <div className="pointer-events-none absolute bottom-4 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-sky-100/70 blur-3xl" />

      <section className="glass-card w-full max-w-md rounded-[2rem] p-6 sm:p-8">
        <div className="mb-6">
          <Link
            href="/"
            className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs font-semibold text-slate-700"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-black text-white">
              A
            </span>
            AuraLab
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            로그인 / 회원가입
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            소셜 계정으로 10초 만에 로그인하고 AI 성형 시뮬레이션을 시작하세요.
          </p>
        </div>

        <SocialLoginPanel callbackUrl={callbackUrl} />
      </section>
    </main>
  );
}
