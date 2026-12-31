export function ErrorMessage({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-2xl bg-danger-tint p-4 text-danger text-sm"
    >
      {children}
    </p>
  );
}
