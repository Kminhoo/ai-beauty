"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@ai-avatar/ui";

type NameEditorProps = {
  initialName: string;
};

export function NameEditor({ initialName }: NameEditorProps) {
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onSave = async () => {
    if (!name.trim()) {
      setError("이름을 입력해주세요.");
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/user-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "이름 변경에 실패했습니다.");
      }
      setMessage("이름이 변경되었습니다.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "이름 변경 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">이름 변경</p>
      <div className="grid gap-2 sm:grid-cols-[1fr_auto]">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="이름 입력 (2~30자)"
          maxLength={30}
        />
        <Button
          type="button"
          onClick={() => void onSave()}
          disabled={isSaving}
          className="h-10 rounded-xl bg-slate-900 px-4 text-xs text-white hover:bg-slate-800"
        >
          {isSaving ? "저장 중..." : "저장"}
        </Button>
      </div>
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
      {message ? <p className="text-xs text-emerald-600">{message}</p> : null}
    </div>
  );
}

