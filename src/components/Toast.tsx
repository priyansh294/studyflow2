import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../hooks/useTracker';

interface ToastStackProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-20 left-4 right-4 z-50 flex flex-col items-center gap-2 pointer-events-none md:bottom-6 md:left-auto md:right-6 md:items-end"
    >
      {toasts.map((t) => {
        const isError = t.kind === 'error';
        const isSuccess = t.kind === 'success';
        return (
          <div
            key={t.id}
            role={isError ? 'alert' : 'status'}
            className={`pointer-events-auto flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium shadow-lg max-w-sm ${
              isError
                ? 'bg-rose-50 border-rose-300 text-rose-900'
                : isSuccess
                  ? 'bg-teal-50 border-teal-300 text-teal-900'
                  : 'bg-white border-slate-300 text-slate-800'
            }`}
          >
            {isError ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            ) : isSuccess ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-slate-600" aria-hidden="true" />
            )}
            <span className="flex-1">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-500 hover:text-slate-900 hover:bg-black/5"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
