import { redirect } from "next/navigation";
import { auth } from "@/auth";

export default async function MyPage() {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl px-4 py-10 sm:px-6">
      <section className="glass-card w-full rounded-3xl p-6">
        <h1 className="text-2xl font-semibold text-slate-950">마이페이지</h1>
        <p className="mt-2 text-sm text-slate-600">
          로그인된 계정 정보를 확인할 수 있습니다.
        </p>

        <div className="mt-5 space-y-2 rounded-2xl border border-slate-200 bg-white/80 p-4 text-sm text-slate-700">
          <p>
            <span className="font-semibold">이름: </span>
            {session.user?.name ?? "-"}
          </p>
          <p>
            <span className="font-semibold">이메일: </span>
            {session.user?.email ?? "-"}
          </p>
        </div>
      </section>
    </main>
  );
}

