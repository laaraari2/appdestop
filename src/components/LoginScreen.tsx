import React, { useState } from 'react';
import { Lock, LogIn, Shield, User, Check, AlertCircle, Eye, EyeOff } from 'lucide-react';
import type { AppUser, SchoolInfo } from '../types/school';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from '../utils/moroccanEmblem';

interface LoginScreenProps {
  users: AppUser[];
  schoolInfo: SchoolInfo;
  onLogin: (user: AppUser) => void;
  isFr?: boolean;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  users,
  schoolInfo,
  onLogin,
  isFr = false,
}) => {
  const [selectedUserId, setSelectedUserId] = useState<string>(users[0]?.id || '');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const selectedUser = users.find((u) => u.id === selectedUserId) || users[0];

  const handleSelectUser = (user: AppUser) => {
    setSelectedUserId(user.id);
    setPin('');
    setErrorMsg('');
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedUser) return;

    const userPin = (selectedUser.pin || '0000').trim();
    const enteredPin = pin.trim();

    // If user has no PIN or entered PIN matches
    if (!userPin || enteredPin === userPin) {
      setErrorMsg('');
      onLogin(selectedUser);
    } else {
      setErrorMsg(isFr ? 'Code PIN incorrect, veuillez réessayer.' : 'رمز PIN غير صحيح، يرجى إعادة المحاولة.');
    }
  };

  const handleNumClick = (digit: string) => {
    if (pin.length < 8) {
      setPin((prev) => prev + digit);
      setErrorMsg('');
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setErrorMsg('');
  };

  const handleClear = () => {
    setPin('');
    setErrorMsg('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/85 backdrop-blur-md p-4 overflow-y-auto animate-in fade-in duration-200"
      dir={isFr ? 'ltr' : 'rtl'}
    >
      <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-300 overflow-hidden text-right">
        {/* Header with Emblem & School Info */}
        <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-5 text-center relative border-b-2 border-amber-500">
          <div className="flex items-center justify-center gap-3 mb-2">
            <img
              src={MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
              alt="وزارة التربية الوطنية"
              className="h-14 w-auto object-contain filter drop-shadow-md"
            />
          </div>
          <h2 className="text-lg sm:text-xl font-black text-amber-300 tracking-wide drop-shadow-sm">
            {isFr ? 'Portail de Connexion — Administration Pédagogique' : 'بوابة تسجيل الدخول — الإدارة التربوية'}
          </h2>
          <div className="text-xs sm:text-sm font-bold text-slate-200 mt-1 flex flex-wrap items-center justify-center gap-2">
            <span>{schoolInfo.institution || 'المؤسسة التعليمية'}</span>
            <span className="text-amber-400">•</span>
            <span>{schoolInfo.academicYear || '2026/2027'}</span>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Section 1: Choose User */}
          <div>
            <label className="block text-xs font-black text-slate-800 mb-2.5 flex items-center gap-1.5">
              <User className="w-4 h-4 text-blue-700" />
              <span>{isFr ? 'Sélectionner votre compte :' : '1. اختَر حساب المستخدم :'}</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {users.map((u) => {
                const isSelected = u.id === selectedUserId;
                const isDirector = u.role === 'مدير المؤسسة';
                const isSupervisor = u.role === 'الحارس العام';

                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSelectUser(u)}
                    className={`p-3 rounded-xl border-2 text-right transition cursor-pointer flex flex-col justify-between gap-1.5 relative ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/80 shadow-md ring-2 ring-blue-300/60'
                        : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/80 hover:border-slate-300'
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute top-2 left-2 w-5 h-5 bg-blue-700 text-white rounded-full flex items-center justify-center text-xs shadow-xs">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                    <div>
                      <div className="text-xl mb-0.5">
                        {isDirector ? '👑' : isSupervisor ? '📋' : '📝'}
                      </div>
                      <div className="font-black text-xs text-slate-900 leading-tight">
                        {u.fullName}
                      </div>
                      <div className="text-[11px] font-extrabold text-blue-800 mt-0.5">
                        {u.role}
                      </div>
                    </div>
                    <div className="mt-1">
                      {isDirector && (
                        <span className="text-[9.5px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded border border-amber-200 block text-center">
                          صلاحية شاملة
                        </span>
                      )}
                      {isSupervisor && (
                        <span className="text-[9.5px] font-bold bg-indigo-100 text-indigo-900 px-1.5 py-0.5 rounded border border-indigo-200 block text-center">
                          {u.assignedClasses && u.assignedClasses.length > 0
                            ? `${u.assignedClasses.length} أقسام مسندة`
                            : 'جميع الأقسام'}
                        </span>
                      )}
                      {!isDirector && !isSupervisor && (
                        <span className="text-[9.5px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200 block text-center">
                          أعمال الكتابة
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Enter PIN */}
          <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-700" />
                <span>
                  {isFr
                    ? `Code PIN de sécurité pour ${selectedUser?.fullName} :`
                    : `2. أدخل الرمز السري (PIN) لحساب: ${selectedUser?.fullName} :`}
                </span>
              </label>
            </div>

            <div className="flex items-center gap-2 max-w-sm mx-auto">
              <div className="relative flex-1">
                <input
                  type={showPin ? 'text' : 'password'}
                  maxLength={8}
                  autoFocus
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setErrorMsg('');
                  }}
                  placeholder="••••"
                  className="w-full text-center tracking-widest text-lg font-mono font-black py-2.5 px-4 bg-slate-50 border-2 border-slate-300 focus:border-blue-600 focus:bg-white rounded-xl shadow-inner focus:outline-none transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPin(!showPin)}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-1"
                  title={showPin ? 'إخفاء الرمز' : 'إظهار الرمز'}
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-gradient-to-r from-blue-700 to-indigo-800 hover:from-blue-800 hover:to-indigo-900 text-white font-black text-xs sm:text-sm rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition hover:scale-102 active:scale-98 shrink-0"
              >
                <LogIn className="w-4 h-4" />
                <span>{isFr ? 'Se connecter' : 'تسجيل الدخول'}</span>
              </button>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-red-600 bg-red-50 border border-red-200 py-1.5 px-3 rounded-lg max-w-sm mx-auto">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Quick Numeric Keypad */}
            <div className="max-w-[240px] mx-auto pt-2">
              <div className="grid grid-cols-3 gap-1.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleNumClick(n)}
                    className="py-2 bg-slate-100 hover:bg-slate-200 active:bg-blue-100 font-mono text-base font-black text-slate-800 rounded-lg border border-slate-200 transition cursor-pointer"
                  >
                    {n}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleClear}
                  className="py-2 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold rounded-lg border border-red-200 transition cursor-pointer"
                  title="مسح"
                >
                  C
                </button>
                <button
                  type="button"
                  onClick={() => handleNumClick('0')}
                  className="py-2 bg-slate-100 hover:bg-slate-200 active:bg-blue-100 font-mono text-base font-black text-slate-800 rounded-lg border border-slate-200 transition cursor-pointer"
                >
                  0
                </button>
                <button
                  type="button"
                  onClick={handleBackspace}
                  className="py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 transition cursor-pointer"
                  title="حذف آخر رقم"
                >
                  ⌫
                </button>
              </div>
            </div>
          </form>

          {/* Security Note Footer */}
          <div className="pt-2 border-t border-slate-200 text-center text-[10.5px] font-bold text-slate-500 flex items-center justify-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {isFr
                ? 'Accès sécurisé et filtré selon les droits et attributions.'
                : 'نظام حماية داخلي وتصفية للمهام والصلاحيات والأقسام المسندة.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
