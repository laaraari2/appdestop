import React from 'react';
import { ShieldCheck, Award, Lock, X, Fingerprint, CheckCircle2 } from 'lucide-react';
import type { LicenseState } from '../types/school';

interface DeveloperCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  licenseState: LicenseState;
}

export const DeveloperCertificateModal: React.FC<DeveloperCertificateModalProps> = ({
  isOpen,
  onClose,
  licenseState,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div
        dir="rtl"
        className="relative w-full max-w-xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 border-2 border-amber-500/60 rounded-2xl shadow-[0_0_50px_rgba(245,158,11,0.25)] p-6 sm:p-8 text-white overflow-hidden space-y-5"
      >
        {/* Background Watermark Pattern */}
        <div className="absolute -end-12 -top-12 opacity-5 pointer-events-none select-none">
          <Award className="w-80 h-80 text-amber-300" />
        </div>

        {/* Top Header */}
        <div className="flex items-start justify-between border-b border-amber-500/30 pb-4 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center text-slate-950 shadow-lg shadow-amber-500/30">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-amber-400 tracking-wider uppercase flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>شهادة التوثيق والملكية الفكرية الأصلية</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                وثيقة إثبات هوية المطور والمؤلف
              </h2>
              <div className="text-[11px] text-slate-400 font-mono" dir="ltr">
                Certificat Officiel d'Authenticité & Propriété Intellectuelle
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition cursor-pointer"
            title="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Certificate Card */}
        <div className="relative z-10 bg-slate-900/80 border border-amber-500/30 rounded-xl p-5 space-y-4 shadow-inner">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="text-xs text-slate-400 font-bold">المصمم والمطور الأصلي للبرنامج:</div>
              <div className="text-lg sm:text-xl font-black text-amber-300">
                الأستاذ مصطفى لعرعري
              </div>
              <div className="text-xs font-mono font-bold text-slate-300 tracking-wide" dir="ltr">
                Concepteur & Auteur Développeur : LAARAARI MUSTAPHA
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>ملكية فكرية موثقة</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 space-y-1">
              <div className="text-slate-400 text-[11px] font-bold flex items-center gap-1.5">
                <Fingerprint className="w-3.5 h-3.5 text-blue-400" />
                <span>البصمة الرقمية للترخيص (Dev Signature)</span>
              </div>
              <div className="font-mono text-[11px] text-blue-300 font-bold" dir="ltr">
                DEV-LAARAARI-2026-HASH-SECURE
              </div>
            </div>

            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-800 space-y-1">
              <div className="text-slate-400 text-[11px] font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-400" />
                <span>معرف الجهاز المصرح له (Hardware ID)</span>
              </div>
              <div className="font-mono text-[11px] text-slate-300 truncate" dir="ltr">
                {licenseState.deviceId || 'WIN-REGISTERED'}
              </div>
            </div>
          </div>

          <div className="text-xs leading-relaxed text-slate-300 bg-amber-500/5 p-3 rounded border border-amber-500/20">
            <p className="font-semibold text-amber-200">
              ⚖️ تنبيه قانوني وحماية برمجية:
            </p>
            <p className="mt-1 text-[11px] text-slate-300">
              هذا المصنف البرمجي (الإدارة التربوية) مسجل ومحمي تقنياً باسم مطوره الحصري{' '}
              <strong className="text-white">مصطفى لعرعري (LAARAARI MUSTAPHA)</strong>. أي استنساخ،
              أو تفكيك، أو إعادة بيع، أو محاولة لنسب العمل لغير صاحبه يعتبر خرقاً صريحاً للقوانين
              الجاري بها العمل في حماية حقوق الملكية الفكرية والبرمجية.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 pt-1 relative z-10">
          <div className="text-[11px] font-mono">
            Tous droits strictement réservés © 2026 LAARAARI MUSTAPHA
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-slate-950 font-black rounded-lg shadow-md cursor-pointer transition text-xs"
          >
            إغلاق وثيقة التوثيق
          </button>
        </div>
      </div>
    </div>
  );
};
