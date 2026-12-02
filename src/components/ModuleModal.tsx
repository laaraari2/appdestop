import React, { useEffect, useRef } from 'react';
import { Download, Printer, X } from 'lucide-react';
import { downloadPrintableDocument, printDocument } from '../utils/printUtils';
import { useLanguage } from '../i18n/LanguageContext';

interface ModuleModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  onPrint?: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}

export const ModuleModal: React.FC<ModuleModalProps> = ({
  title,
  subtitle,
  onClose,
  onPrint,
  maxWidthClass = 'max-w-6xl',
  children,
}) => {
  const { t, dir } = useLanguage();
  const printAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handlePrint = () => {
    if (onPrint) {
      onPrint();
      return;
    }
    printDocument({ element: printAreaRef.current, title });
  };

  const handleDownloadPrintable = () => {
    downloadPrintableDocument(printAreaRef.current, title);
  };

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-2 sm:p-5 backdrop-blur-[2px] print:static print:block print:bg-white print:p-0 print:backdrop-blur-none"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        ref={printAreaRef}
        className={`w-full ${maxWidthClass} max-h-[94vh] flex flex-col bg-white border-2 border-slate-800 rounded-lg shadow-2xl overflow-hidden print-only-area print:max-h-none print:overflow-visible print:block print:border-0 print:shadow-none`}
      >
        {/* Top Modal Header */}
        <div className="no-print flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-gradient-to-l from-[#a4463f] to-[#87322c] text-white border-b-2 border-slate-800 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-xl font-bold truncate">{title}</h2>
            {subtitle && (
              <p className="text-[11px] sm:text-sm text-amber-100/95 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-bold bg-amber-400 text-slate-950 rounded border border-slate-900 hover:bg-amber-300 focus-visible:outline-2 focus-visible:outline-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>{t('print')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPrintable}
              title="PDF"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-emerald-500 text-white rounded border border-slate-900 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-bold bg-white text-slate-900 rounded border border-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-amber-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>{t('backToDashboard')}</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 bg-slate-50 text-slate-900 print:overflow-visible print:p-0 print:bg-white">
          {children}
        </div>
      </div>
    </div>
  );
};
