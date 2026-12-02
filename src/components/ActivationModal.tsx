import React, { useState } from 'react';
import { KeyRound, ShieldCheck, Copy, Check, AlertCircle, FileCheck, Loader2 } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { LicenseState } from '../types/school';

interface ActivationModalProps {
  licenseState: LicenseState;
  onActivated: (newState: LicenseState) => void;
  canDismiss?: boolean;
  onClose?: () => void;
}

export const ActivationModal: React.FC<ActivationModalProps> = ({
  licenseState,
  onActivated,
  canDismiss = false,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [copiedHwid, setCopiedHwid] = useState(false);

  const desktop = typeof window !== 'undefined' ? window.mouainDesktop : undefined;

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setCode(text.trim().toUpperCase());
        setErrorMsg('');
      }
    } catch {
      // Ignore clipboard error
    }
  };

  const handleCopyHwid = () => {
    if (desktop?.copyHardwareId) {
      void desktop.copyHardwareId().then(() => {
        setCopiedHwid(true);
        setTimeout(() => setCopiedHwid(false), 2000);
      });
    } else if (licenseState.deviceId) {
      void navigator.clipboard.writeText(licenseState.deviceId).then(() => {
        setCopiedHwid(true);
        setTimeout(() => setCopiedHwid(false), 2000);
      });
    }
  };

  const handleActivate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      setErrorMsg(t('enterValidCode'));
      return;
    }

    setLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      if (desktop?.activateByCode) {
        const res = await desktop.activateByCode(trimmed);
        if (res.success && res.state) {
          setSuccessMsg(t('activationSuccess'));
          setTimeout(() => {
            onActivated(res.state as LicenseState);
          }, 1200);
        } else {
          setErrorMsg(res.error || (isFr ? 'Code d’activation invalide.' : 'كود التفعيل غير صحيح أو تم تعديله.'));
        }
      } else {
        setErrorMsg(isFr ? 'Disponible uniquement sur la version Windows.' : 'التفعيل متاح في النسخة المكتبية فقط.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  const handleImportLic = async () => {
    if (!desktop?.importLicense) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await desktop.importLicense();
      if (res.success && res.state) {
        setSuccessMsg(t('activationSuccess'));
        setTimeout(() => {
          onActivated(res.state as LicenseState);
        }, 1200);
      } else if (!res.canceled) {
        setErrorMsg(isFr ? 'Fichier de licence invalide.' : 'ملف الترخيص غير صالح.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      dir={isFr ? 'ltr' : 'rtl'}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in"
    >
      <div className="relative w-full max-w-lg bg-[#ece9d8] border-2 border-[#333] shadow-2xl rounded p-6 sm:p-7 flex flex-col gap-5">
        {/* Header with Icon */}
        <div className="flex items-center gap-3 border-b-2 border-[#b5b19d] pb-4">
          <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white shadow-md shrink-0">
            <KeyRound className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {t('activationTitle')}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 font-semibold mt-0.5">
              {t('activationSubtitle')}
            </p>
          </div>
          {canDismiss && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-slate-500 hover:text-slate-800 text-lg font-bold p-1"
            >
              ✕
            </button>
          )}
        </div>

        {/* Success Banner */}
        {successMsg && (
          <div className="flex items-center gap-2 p-3 bg-emerald-100 border border-emerald-500 rounded text-emerald-900 text-sm font-bold animate-in fade-in">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Error Banner */}
        {errorMsg && (
          <div className="flex items-center gap-2 p-3 bg-rose-100 border border-rose-500 rounded text-rose-900 text-sm font-bold animate-in fade-in">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Activation Form */}
        <form onSubmit={handleActivate} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-black text-slate-800 uppercase tracking-wide">
              {isFr ? "Code d'activation" : 'كود التفعيل'}
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.toUpperCase());
                  setErrorMsg('');
                }}
                placeholder={t('activationCodePlaceholder')}
                className="w-full font-mono text-center text-sm sm:text-base font-black px-3 py-2.5 bg-white border-2 border-slate-400 focus:border-blue-600 rounded tracking-wider shadow-inner uppercase"
                disabled={loading || Boolean(successMsg)}
                autoFocus
              />
              <button
                type="button"
                onClick={handlePaste}
                title={t('pasteCode')}
                disabled={loading || Boolean(successMsg)}
                className="absolute end-2 classic-bevel-btn px-2.5 py-1 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{t('pasteCode')}</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-500">
              {isFr
                ? 'Exemple : EDU-M-XXXX-XXXX-XXXX-XXXX-XXXX'
                : 'مثال : EDU-M-XXXX-XXXX-XXXX-XXXX-XXXX'}
            </p>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2 mt-1">
            <button
              type="submit"
              disabled={loading || Boolean(successMsg)}
              className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#0070c0] hover:bg-blue-700 text-white font-black text-sm rounded shadow cursor-pointer transition-colors disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t('activating')}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{t('activateButton')}</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleImportLic}
              disabled={loading || Boolean(successMsg)}
              className="classic-bevel-btn px-4 py-2.5 text-xs font-black text-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FileCheck className="w-4 h-4 text-emerald-700" />
              <span>{t('importLicFile')}</span>
            </button>
          </div>
        </form>

        {/* Hardware ID Footer Note */}
        <div className="mt-2 pt-3 border-t border-[#c5c1ad] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold">{t('hardwareIdLabel')}</span>
            <code className="bg-slate-200/80 px-1.5 py-0.5 rounded font-mono font-bold text-[11px] text-slate-800">
              {licenseState.deviceId || 'WIN-IDENTIFIER'}
            </code>
            <button
              type="button"
              onClick={handleCopyHwid}
              title={t('copyHwid')}
              className="classic-bevel-btn px-1.5 py-0.5 text-[10px] font-bold inline-flex items-center gap-0.5"
            >
              {copiedHwid ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
              <span>{copiedHwid ? (isFr ? 'Copié' : 'تم') : t('copyHwid')}</span>
            </button>
          </div>
          <span className="text-[10px] text-slate-500 text-center sm:text-end">
            {t('contactSupport')}
          </span>
        </div>

        {/* Developer Rights & Copyright Footer */}
        <div className="mt-2 pt-2 border-t border-slate-300/80 text-center space-y-0.5">
          <div className="text-[11px] font-bold text-slate-800 flex items-center justify-center gap-2 flex-wrap">
            <span>تطوير وتصميم: <strong className="text-blue-900 font-black">مصطفى لعرعري</strong></span>
            <span className="text-slate-400">|</span>
            <span className="font-mono text-blue-950 font-bold">LAARAARI MUSTAPHA</span>
          </div>
          <div className="text-[10px] text-slate-500 font-semibold">
            جميع الحقوق محفوظة © 2026 — Tous droits réservés
          </div>
        </div>
      </div>
    </div>
  );
};
