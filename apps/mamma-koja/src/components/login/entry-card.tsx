import type { ReactNode } from "react";

/** 로그인하기 전에 보는 화면의 틀 */
export function EntryCard({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-8">
      <div className="w-full max-w-sm rounded-3xl bg-surface p-6 text-center shadow-card">
        <h1 className="wrap-anywhere font-extrabold text-2xl">{title}</h1>
        <p className="mt-2 text-muted">{description}</p>
        {children && <div className="mt-6">{children}</div>}
      </div>
    </main>
  );
}
