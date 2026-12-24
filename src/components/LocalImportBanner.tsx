"use client";

interface LocalImportBannerProps {
  count: number;
  importing: boolean;
  error: string | null;
  onConfirmImport: () => void;
  onDismiss: () => void;
}

export function LocalImportBanner({
  count,
  importing,
  error,
  onConfirmImport,
  onDismiss,
}: LocalImportBannerProps) {
  return (
    <div
      role="region"
      aria-label="Import local prompts"
      className="glass-bar fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-xl rounded-2xl px-4 py-3 flex flex-col gap-2 animate-panel-reveal"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        <div className="text-[12.5px] text-primary">
          <span className="font-semibold">
            {count} local {count === 1 ? "prompt" : "prompts"} found
          </span>{" "}
          <span className="text-secondary">
            in this browser. Import them to your Supabase account?
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onConfirmImport}
            disabled={importing}
            className="apple-focus rounded-full px-3.5 py-1 text-[12px] font-medium text-white active:scale-95 disabled:opacity-50 transition-all"
            style={{ backgroundColor: "var(--accent-color)" }}
          >
            {importing ? "Importing…" : "Import"}
          </button>
          <button
            type="button"
            onClick={onDismiss}
            disabled={importing}
            className="apple-focus rounded-full px-2.5 py-1 text-[12px] font-medium text-secondary hover:text-primary hover:bg-[var(--hover-bg)] disabled:opacity-50 transition-colors"
          >
            Not Now
          </button>
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-[12px] font-medium"
          style={{ color: "var(--destructive-color)" }}
        >
          {error} Local data has been kept intact.
        </p>
      )}
    </div>
  );
}
