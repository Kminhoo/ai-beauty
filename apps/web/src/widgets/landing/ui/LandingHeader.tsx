"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import { signOut, useSession } from "next-auth/react";
import { Button } from "@ai-avatar/ui";

export function LandingHeader() {
  const { data: session, status } = useSession();
  const isLoggedIn = status === "authenticated" && Boolean(session?.user);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuRef = useRef<HTMLDivElement | null>(null);
  const avatarSrc = session?.user?.image ?? session?.user?.profileImage ?? "";
  const fallbackText = useMemo(() => {
    const source = session?.user?.name ?? session?.user?.email ?? "U";
    return source.slice(0, 1).toUpperCase();
  }, [session?.user?.email, session?.user?.name]);

  useEffect(() => {
    const onClickOutside = (event: MouseEvent | TouchEvent) => {
      const target = event.target as Node | null;
      if (profileMenuRef.current && target && !profileMenuRef.current.contains(target)) {
        setIsProfileMenuOpen(false);
      }
      if (mobileMenuRef.current && target && !mobileMenuRef.current.contains(target)) {
        setIsMobileMenuOpen(false);
      }
    };

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsProfileMenuOpen(false);
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("touchstart", onClickOutside);
    document.addEventListener("keydown", onEscape);

    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("touchstart", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-white/70 bg-white/60 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="inline-flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-900 text-xs font-black text-white">
            A
          </span>
          <span className="text-sm font-semibold tracking-tight text-slate-900 sm:text-base">
            AuraLab
          </span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/services"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-white/70"
            >
              AI 성형
            </Link>
            <Link
              href="/skin-ingredient"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-white/70"
            >
              피부 성분
            </Link>
            <Link
              href="/product-match"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-white/70"
            >
              제품 매칭
            </Link>
            <Link
              href="/recovery-check"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-white/70"
            >
              회복 체크
            </Link>
          </nav>

          {isLoggedIn ? (
            <>
              <div className="relative hidden md:block" ref={profileMenuRef}>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                  className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-white p-0 outline-none"
                  aria-haspopup="menu"
                  aria-expanded={isProfileMenuOpen}
                  aria-label="프로필 메뉴 열기"
                >
                  {avatarSrc ? (
                    <Image
                      src={avatarSrc}
                      alt="프로필 아바타"
                      width={40}
                      height={40}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-semibold text-slate-700">{fallbackText}</span>
                  )}
                </Button>
                {isProfileMenuOpen ? (
                  <div className="absolute right-0 top-12 z-20 min-w-[160px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    <Link
                      href="/mypage"
                      onClick={() => setIsProfileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      마이페이지
                    </Link>
                    <Button
                      type="button"
                      onClick={() => void signOut({ callbackUrl: "/" })}
                      variant="outline"
                      className="block h-auto w-full rounded-none border-none bg-transparent px-4 py-2 text-left text-sm font-medium text-slate-700 shadow-none transition-colors hover:bg-slate-50"
                    >
                      로그아웃
                    </Button>
                  </div>
                ) : null}
              </div>

              <div className="relative md:hidden" ref={mobileMenuRef}>
                <Button
                  type="button"
                  onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                  variant="outline"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-700"
                  aria-haspopup="menu"
                  aria-expanded={isMobileMenuOpen}
                  aria-label="모바일 메뉴 열기"
                >
                  {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
                </Button>
                {isMobileMenuOpen ? (
                  <div className="absolute right-0 top-12 z-20 min-w-[170px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    <Link
                      href="/services"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      AI 성형
                    </Link>
                    <Link
                      href="/skin-ingredient"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      피부 성분
                    </Link>
                    <Link
                      href="/product-match"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      제품 매칭
                    </Link>
                    <Link
                      href="/recovery-check"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      회복 체크
                    </Link>
                    <Link
                      href="/mypage"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      마이페이지
                    </Link>
                    <Button
                      type="button"
                      onClick={() => void signOut({ callbackUrl: "/" })}
                      variant="outline"
                      className="block h-auto w-full rounded-none border-none bg-transparent px-4 py-2 text-left text-sm font-medium text-slate-700 shadow-none transition-colors hover:bg-slate-50"
                    >
                      로그아웃
                    </Button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden h-9 items-center rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 md:inline-flex"
              >
                로그인 / 회원가입
              </Link>

              <div className="relative md:hidden" ref={mobileMenuRef}>
                <Button
                  type="button"
                  onClick={() => setIsMobileMenuOpen((prev) => !prev)}
                  variant="outline"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white p-0 text-slate-700"
                  aria-haspopup="menu"
                  aria-expanded={isMobileMenuOpen}
                  aria-label="모바일 메뉴 열기"
                >
                  {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
                </Button>
                {isMobileMenuOpen ? (
                  <div className="absolute right-0 top-12 z-20 min-w-[170px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    <Link
                      href="/services"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      AI 성형
                    </Link>
                    <Link
                      href="/skin-ingredient"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      피부 성분
                    </Link>
                    <Link
                      href="/product-match"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      제품 매칭
                    </Link>
                    <Link
                      href="/recovery-check"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      회복 체크
                    </Link>
                    <Link
                      href="/login"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                    >
                      로그인 / 회원가입
                    </Link>
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
