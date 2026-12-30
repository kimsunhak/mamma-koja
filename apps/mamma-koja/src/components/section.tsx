import { type ReactNode, useId } from "react";

export function Section({
  title,
  children
}: {
  title: string;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <h2 id={titleId} className="mb-3 font-extrabold text-xl">
        {title}
      </h2>
      {children}
    </section>
  );
}
