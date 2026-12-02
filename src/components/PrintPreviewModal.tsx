import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ExternalLink, FileDown, Info, Maximize2, Printer, X } from 'lucide-react';
import {
  exportElementToPdf,
  sanitizeFileName,
  triggerDirectBrowserPrint,
  type PrintPreviewPayload,
} from '../utils/printUtils';
import { useLanguage } from '../i18n/LanguageContext';

interface PrintPreviewModalProps {
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({ onNotify }) => {
  const { t, dir } = useLanguage();
  const [payload, setPayload] = useState<PrintPreviewPayload | null>(null);
  const [landscape, setLandscape] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [sandboxPrintNotice, setSandboxPrintNotice] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<PrintPreviewPayload>).detail;
      if (!detail) return;
      setPayload(detail);
      setLandscape(detail.landscape);
      setSandboxPrintNotice(false);
    };
    window.addEventListener('app:open-print-preview', handleOpen);
    return () => window.removeEventListener('app:open-print-preview', handleOpen);
  }, []);

  useEffect(() => {
    if (!payload) {
      document.body.classList.remove('has-print-preview');
      return;
    }
    document.body.classList.add('has-print-preview');
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPayload(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('has-print-preview');
      window.removeEventListener('keydown', handleKey);
    };
  }, [payload]);

  if (!payload) return null;

  const handleBrowserPrint = () => {
    setSandboxPrintNotice(false);
    // Pass the document HTML so Electron prints it in a dedicated hidden window
    const opened = triggerDirectBrowserPrint(landscape, payload.html);
    if (!opened) {
      setSandboxPrintNotice(true);
    }
  };

  const handlePreviewAndPrint = async () => {
    if (!payload || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    if (typeof window !== 'undefined' && window.mouainDesktop?.previewAndPrint) {
      const res = await window.mouainDesktop.previewAndPrint({
        title: payload.title,
        landscape,
        html: payload.html,
      });
      setIsGeneratingPdf(false);
      if (res.success) {
        onNotify?.('تم فتح الوثيقة في قارئ Windows مع المعاينة الكاملة وخيار الطباعة.', 'success');
      } else {
        onNotify?.('تعذر فتح قارئ PDF. يمكنك استخدام زر الطباعة المباشرة.', 'info');
      }
      return;
    }
    await handleExportPdf();
  };

  const handleExportPdf = async () => {
    if (!sheetRef.current || isGeneratingPdf) return;
    setIsGeneratingPdf(true);

    if (typeof window !== 'undefined' && window.mouainDesktop?.printToPdf) {
      // Send the document HTML so Electron renders it in a dedicated hidden window
      const res = await window.mouainDesktop.printToPdf({
        title: payload.title,
        landscape,
        html: payload.html,
      });
      setIsGeneratingPdf(false);
      if (res.success && res.filePath) {
        onNotify?.(`تم حفظ وثيقة PDF بنجاح في: ${res.filePath}`, 'success');
      } else if (!res.canceled) {
        onNotify?.('تعذر حفظ ملف PDF. يرجى المحاولة مرة أخرى.', 'info');
      }
      return;
    }

    const targetEl = (sheetRef.current.firstElementChild as HTMLElement | null) ?? sheetRef.current;
    const ok = await exportElementToPdf(targetEl, payload.title, { landscape });
    setIsGeneratingPdf(false);
    if (ok) {
      onNotify?.(`تم إنشاء وتحميل ملف «${sanitizeFileName(payload.title)}.pdf» بنجاح`, 'success');
    }
  };

  return createPortal(
    <div
      id="print-preview-portal"
      dir={dir}
      className="fixed inset-0 z-[100] flex flex-col bg-slate-900/90 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t('printPreviewTitle')}
    >
      {/* Print Preview Top Toolbar */}
      <div className="no-print bg-slate-950 text-white border-b border-slate-700 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <Printer className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold truncate">
              {t('printPreviewTitle')} — {payload.title}
            </h3>
            <p className="text-[11px] text-slate-300">
              {t('printPreviewSubtitle')}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLandscape((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 rounded cursor-pointer"
            title="A4"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{landscape ? t('landscape') : t('portrait')}</span>
          </button>

          <button
            type="button"
            onClick={handlePreviewAndPrint}
            disabled={isGeneratingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white rounded cursor-pointer shadow-sm"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{t('systemReaderPrint')}</span>
          </button>

          <button
            type="button"
            onClick={handleBrowserPrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t('directPrint')}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isGeneratingPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white rounded cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>{isGeneratingPdf ? t('generatingPdf') : t('exportToPdf')}</span>
          </button>

          <button
            type="button"
            onClick={() => setPayload(null)}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs sm:text-sm font-bold bg-white text-slate-900 hover:bg-slate-200 rounded cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>{t('close')}</span>
          </button>
        </div>
      </div>

      {/* Inline sandbox explanation only if browser blocks direct window.print() inside preview iframe */}
      {sandboxPrintNotice && (
        <div className="no-print bg-amber-50 border-b border-amber-300 px-4 py-2 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <Info className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              متصفح المعاينة يمنع نافذة الطابعة المباشرة من داخل هذا الإطار؛ يمكنك الضغط على زر{' '}
              <strong>«إنشاء ملف PDF»</strong> أعلاه لتحميل الوثيقة فوراً بصيغة PDF وطباعتها كاملة.
            </span>
          </div>
          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isGeneratingPdf}
            className="px-3 py-1 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer"
          >
            تحميل PDF الآن
          </button>
        </div>
      )}

      {/* A4 Paper Sheet Preview Canvas */}
      <div className="flex-1 overflow-auto p-4 sm:p-6 flex justify-center items-start">
        <style>{`
          .print-preview-sheet [data-wide-print-table="1"] {
            width: 100% !important;
            min-width: 0 !important;
            table-layout: fixed !important;
            font-size: 8.5px !important;
          }
          .print-preview-sheet [data-wide-print-table="1"] th,
          .print-preview-sheet [data-wide-print-table="1"] td {
            padding: 2px 1px !important;
            font-size: 8.5px !important;
            line-height: 1.2 !important;
          }
          .print-preview-sheet [data-wide-print-table="1"] thead tr:first-child th:first-child {
            width: 22px !important;
          }
          .print-preview-sheet [data-wide-print-table="1"] thead tr:first-child th[colspan="2"] {
            width: auto !important;
            min-width: 0 !important;
          }
          .print-preview-sheet [data-wide-print-table="1"] thead tr:first-child th:nth-last-child(-n+3) {
            width: 42px !important;
          }
          .print-preview-sheet [data-wide-print-table="1"] [data-print-name-col="1"] {
            width: 92px !important;
            max-width: 92px !important;
            padding: 2px 4px !important;
            white-space: nowrap !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            position: static !important;
          }
          @media print {
            .print-preview-sheet {
              box-shadow: none !important;
              border: none !important;
              width: 100% !important;
              max-width: none !important;
              padding: 0 !important;
              margin: 0 !important;
            }
          }
        `}</style>
        <div
          ref={sheetRef}
          className={`print-preview-sheet bg-white text-slate-900 shadow-2xl border border-slate-300 rounded-xs p-5 sm:p-6 transition-all ${
            landscape ? 'w-[1140px] min-w-[1140px]' : 'w-full max-w-[820px]'
          }`}
          dangerouslySetInnerHTML={{ __html: payload.html }}
        />
      </div>
    </div>,
    document.body
  );
};
