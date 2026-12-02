import React from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  variant?: 'success' | 'info';
}

export const ToastBanner: React.FC<{
  toast: ToastMessage | null;
  onDismiss: () => void;
}> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isInfo = toast.variant === 'info';

  return (
    <div
      role="status"
      aria-live="polite"
      className="no-print fixed bottom-4 left-4 z-[60] max-w-md flex items-center gap-2.5 px-4 py-2.5 rounded-md shadow-xl border-2 border-slate-900 bg-white text-slate-900 text-xs sm:text-sm font-bold"
    >
      {isInfo ? (
        <Info className="w-4 h-4 text-blue-700 shrink-0" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
      )}
      <span className="flex-1">{toast.text}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="إغلاق التنبيه"
        className="p-0.5 text-slate-500 hover:text-slate-900 cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
