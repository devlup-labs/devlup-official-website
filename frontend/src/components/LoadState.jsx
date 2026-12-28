import { useEffect, useState } from "react";
import Cta from "./Cta";

const SLOW_AFTER_MS = 4000;

/** Loading, empty and error messages shared by the content pages. */
export default function LoadState({ loading = false, title, message, actionLabel, onAction }) {
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    if (!loading) return undefined;
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [loading]);

  return (
    <div className="flex min-h-dvh w-full items-center justify-center px-6 py-28">
      <div role="status" className="flex max-w-md flex-col items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-8 py-8 text-center text-[var(--text-primary)] shadow-xl">
        {loading && (
          <div aria-hidden="true" className="h-12 w-12 animate-spin rounded-full border-4 border-blue-400 border-t-blue-600" />
        )}
        <p className="text-lg font-semibold">{title}</p>
        {loading && isSlow && (
          <p className="text-base opacity-80">Still working on it. The first visit after a quiet spell can take a little longer.</p>
        )}
        {!loading && message && <p className="text-base opacity-80">{message}</p>}
        {!loading && onAction && <Cta onClick={onAction}>{actionLabel}</Cta>}
      </div>
    </div>
  );
}
