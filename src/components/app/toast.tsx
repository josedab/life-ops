export type ToastMessage = {
  message: string;
  action?: { label: string; onClick: () => void };
};

export function Toast({
  toast,
  onDismiss,
  compact = false,
}: {
  toast: ToastMessage;
  onDismiss: () => void;
  compact?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed left-1/2 z-[1200] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--ink)] px-4 py-3 text-sm font-medium text-white shadow-2xl ${
        compact ? "bottom-6" : "bottom-24 lg:bottom-6"
      }`}
    >
      <span className="size-2 rounded-full bg-[var(--accent)]" />
      {toast.message}
      {toast.action ? (
        <button
          type="button"
          className="ml-2 min-h-8 cursor-pointer rounded-lg bg-white/12 px-2.5 text-xs font-semibold text-[var(--accent)] hover:bg-white/18"
          onClick={() => {
            toast.action?.onClick();
            onDismiss();
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
    </div>
  );
}
