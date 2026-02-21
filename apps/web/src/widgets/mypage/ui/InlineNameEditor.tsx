"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@ai-avatar/ui";

type InlineNameEditorProps = {
  initialName: string;
};

export function InlineNameEditor({ initialName }: InlineNameEditorProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(initialName);
  const [draft, setDraft] = useState(initialName);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onStartEdit = () => {
    setDraft(name);
    setError(null);
    setIsEditing(true);
  };

  const onCancel = () => {
    setDraft(name);
    setError(null);
    setIsEditing(false);
  };

  const onSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setError("이름을 입력해주세요.");
      return;
    }
    if (trimmed.length < 2 || trimmed.length > 30) {
      setError("이름은 2~30자여야 합니다.");
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/user-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "이름 변경에 실패했습니다.");
      }

      setName(trimmed);
      setIsEditing(false);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "이름 변경 중 오류가 발생했습니다.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div className="space-y-1">
        <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={30}
            autoFocus
            placeholder="이름 입력 (2~30자)"
          />
          <Button
            type="button"
            onClick={() => void onSave()}
            disabled={isSaving}
            className="h-10 rounded-xl bg-slate-900 px-3 text-xs text-white hover:bg-slate-800"
          >
            {isSaving ? "저장 중..." : "저장"}
          </Button>
          <Button
            type="button"
            onClick={onCancel}
            variant="outline"
            className="h-10 rounded-xl border-slate-200 px-3 text-xs text-slate-700"
          >
            취소
          </Button>
        </div>
        {error ? <p className="text-xs text-rose-600">{error}</p> : null}
      </div>
    );
  }

  return (
    <Button
      type="button"
      onClick={onStartEdit}
      variant="outline"
      className="group h-auto border-none bg-transparent p-0 text-left shadow-none hover:bg-transparent"
      aria-label="이름 수정"
      title="이름 수정"
    >
      <p className="text-lg font-semibold text-slate-950 underline-offset-2 group-hover:underline">
        {name}
      </p>
    </Button>
  );
}
