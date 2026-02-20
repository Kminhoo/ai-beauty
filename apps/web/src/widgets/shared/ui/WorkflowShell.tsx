import type { ReactNode } from "react";

type WorkflowPageProps = {
  title: string;
  description: string;
  eyebrow?: string;
  children: ReactNode;
};

export function WorkflowPage({
  title,
  description,
  eyebrow = "AuraLab",
  children,
}: WorkflowPageProps) {
  return (
    <main className="relative min-h-screen overflow-x-hidden py-6">
      <div className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-pink-200/65 blur-3xl" />
      <div className="pointer-events-none absolute right-[-80px] top-24 h-80 w-80 rounded-full bg-sky-100/70 blur-3xl" />
      <div className="pointer-events-none absolute left-1/3 top-1/2 h-72 w-72 rounded-full bg-amber-50/80 blur-3xl" />

      <div className="mx-auto w-full max-w-5xl px-3 sm:px-5">
        <header className="glass-card mb-6 rounded-[2rem] p-5 sm:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">
            {eyebrow}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 sm:text-base">{description}</p>
        </header>

        <div className="space-y-6">{children}</div>
      </div>
    </main>
  );
}

type StepSectionProps = {
  icon: ReactNode;
  title: string;
  description: string;
  children: ReactNode;
};

export function StepSection({
  icon,
  title,
  description,
  children,
}: StepSectionProps) {
  return (
    <section className="space-y-4 rounded-[2rem] border border-white/70 bg-white/38 p-4 backdrop-blur-sm sm:p-5">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.75)]">
          {icon}
        </div>
        <div>
          <h2 className="text-lg font-semibold text-slate-900 sm:text-xl">{title}</h2>
          <p className="text-sm text-slate-600">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
