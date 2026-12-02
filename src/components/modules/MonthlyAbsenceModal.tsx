import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  Upload,
  Phone,
} from 'lucide-react';
import type {
  MonthlyAbsenceEntry,
  MonthlyAbsenceMonthData,
  MonthlyAbsenceStore,
  SchoolInfo,
  Student,
} from '../../types/school';
import {
  exportRowsToExcel,
  parseMonthlyAbsenceRegisterExcel,
} from '../../utils/excelUtils';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from '../../utils/moroccanEmblem';
import { exportElementToPdf, printDocument } from '../../utils/printUtils';
import { exportStyledMonthlyAbsenceExcel } from '../../utils/styledMonthlyExcel';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface MonthlyAbsenceModalProps {
  students: Student[];
  schoolInfo: SchoolInfo;
  store: MonthlyAbsenceStore;
  onUpdateStore: (next: MonthlyAbsenceStore) => void;
  onOpenParentContact?: (
    studentId?: string,
    className?: string,
    dateStr?: string,
    period?: 'AM' | 'PM' | 'FULL_DAY'
  ) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

interface AcademicMonthOption {
  key: string;
  label: string;
}

const ACADEMIC_MONTHS: AcademicMonthOption[] = [
  { key: '2026-09', label: 'شتنبر 2026' },
  { key: '2026-10', label: 'أكتوبر 2026' },
  { key: '2026-11', label: 'نوفمبر 2026' },
  { key: '2026-12', label: 'دجنبر 2026' },
  { key: '2027-01', label: 'يناير 2027' },
  { key: '2027-02', label: 'فبراير 2027' },
  { key: '2027-03', label: 'مارس 2027' },
  { key: '2027-04', label: 'أبريل 2027' },
  { key: '2027-05', label: 'ماي 2027' },
  { key: '2027-06', label: 'يونيو 2027' },
];

interface MonthDayInfo {
  day: number;
  dayPadded: string;
  shortWeekday: string;
  isWeekend: boolean;
}

const WEEKDAY_SHORT = ['أح', 'إث', 'ثل', 'أر', 'خم', 'جم', 'سب'];

function getMonthDays(monthKey: string): MonthDayInfo[] {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr) || 2026;
  const month = Number(mStr) || 11;
  const daysInMonth = new Date(year, month, 0).getDate();
  const list: MonthDayInfo[] = [];

  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month - 1, d);
    const dow = dt.getDay(); // 0 = Sunday, 6 = Saturday
    list.push({
      day: d,
      dayPadded: String(d).padStart(2, '0'),
      shortWeekday: WEEKDAY_SHORT[dow],
      isWeekend: dow === 0 || dow === 6,
    });
  }
  return list;
}

export function buildInitialMonthlyAbsenceStore(students: Student[]): MonthlyAbsenceStore {
  const monthDays = getMonthDays('2026-11');
  const studyDays = monthDays.filter((d) => !d.isWeekend);
  const entries: Record<string, MonthlyAbsenceEntry> = {};

  students.forEach((s, idx) => {
    const uHalves = s.unjustifiedHours > 0 ? Math.min(6, Math.max(1, Math.round(s.unjustifiedHours / 2))) : 0;
    const jHalves = s.justifiedHours > 0 ? Math.min(4, Math.max(1, Math.round(s.justifiedHours / 2))) : 0;
    const dailyMarks: Record<string, 'u' | 'j' | 'l'> = {};

    let slotIdx = (idx * 3) % Math.max(1, studyDays.length * 2);
    const takeSlot = (): string => {
      const dayObj = studyDays[Math.floor(slotIdx / 2) % studyDays.length];
      const period = slotIdx % 2 === 0 ? 'AM' : 'PM';
      slotIdx += 2;
      return `${dayObj.dayPadded}-${period}`;
    };

    for (let i = 0; i < uHalves; i++) {
      dailyMarks[takeSlot()] = 'u';
    }
    for (let i = 0; i < jHalves; i++) {
      dailyMarks[takeSlot()] = 'j';
    }
    const sampleLates = idx % 4 === 0 ? 2 : idx % 3 === 0 ? 1 : 0;
    for (let i = 0; i < sampleLates; i++) {
      const k = takeSlot();
      if (!dailyMarks[k]) dailyMarks[k] = 'l';
    }

    let finalU = 0;
    let finalJ = 0;
    let finalL = 0;
    for (const v of Object.values(dailyMarks)) {
      if (v === 'u') finalU++;
      else if (v === 'j') finalJ++;
      else if (v === 'l') finalL++;
    }

    if (finalU > 0 || finalJ > 0 || finalL > 0) {
      entries[s.id] = {
        unjustifiedHalves: finalU,
        justifiedHalves: finalJ,
        lateCount: finalL,
        dailyMarks,
      };
    }
  });

  return {
    '2026-11': {
      workingHalfDays: studyDays.length * 2,
      entries,
    },
  };
}

export const MonthlyAbsenceModule: React.FC<MonthlyAbsenceModalProps> = ({
  students,
  schoolInfo,
  store,
  onUpdateStore,
  onOpenParentContact,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const formatMonthLabel = (key: string, label: string) => {
    if (!isFr) return label;
    const monthsFr: Record<string, string> = {
      '2026-09': 'Septembre 2026',
      '2026-10': 'Octobre 2026',
      '2026-11': 'Novembre 2026',
      '2026-12': 'Décembre 2026',
      '2027-01': 'Janvier 2027',
      '2027-02': 'Février 2027',
      '2027-03': 'Mars 2027',
      '2027-04': 'Avril 2027',
      '2027-05': 'Mai 2027',
      '2027-06': 'Juin 2027',
    };
    return monthsFr[key] ?? label;
  };
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-11');
  const [activeView, setActiveView] = useState<'register' | 'summary'>('register');

  const classes = useMemo(
    () => Array.from(new Set(students.map((s) => s.className))),
    [students]
  );
  const [selectedClass, setSelectedClass] = useState<string>(classes[0] ?? '');
  const [searchTerm, setSearchTerm] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const printAreaRef = useRef<HTMLDivElement>(null);
  const excelInputRef = useRef<HTMLInputElement>(null);

  const monthDays = useMemo(() => getMonthDays(selectedMonth), [selectedMonth]);
  const studyDaysCount = useMemo(
    () => monthDays.filter((d) => !d.isWeekend).length,
    [monthDays]
  );
  const monthTotalHalfDays = Math.max(2, studyDaysCount * 2);

  const currentMonthData: MonthlyAbsenceMonthData = useMemo(() => {
    const existing = store[selectedMonth];
    if (existing) return existing;
    return {
      workingHalfDays: monthTotalHalfDays,
      entries: {},
    };
  }, [store, selectedMonth, monthTotalHalfDays]);

  const monthLabel =
    ACADEMIC_MONTHS.find((m) => m.key === selectedMonth)?.label ?? selectedMonth;

  const patchMonthData = (updater: (prev: MonthlyAbsenceMonthData) => MonthlyAbsenceMonthData) => {
    const base: MonthlyAbsenceMonthData = store[selectedMonth] ?? {
      workingHalfDays: monthTotalHalfDays,
      entries: {},
    };
    onUpdateStore({
      ...store,
      [selectedMonth]: updater(base),
    });
  };

  const getEntry = (studentId: string): MonthlyAbsenceEntry =>
    currentMonthData.entries[studentId] ?? {
      unjustifiedHalves: 0,
      justifiedHalves: 0,
      lateCount: 0,
      dailyMarks: {},
    };

  const cycleDailyMark = (studentId: string, dayPadded: string, period: 'AM' | 'PM') => {
    const markKey = `${dayPadded}-${period}`;
    patchMonthData((prev) => {
      const cur = prev.entries[studentId] ?? {
        unjustifiedHalves: 0,
        justifiedHalves: 0,
        lateCount: 0,
        dailyMarks: {},
      };
      const marks = { ...(cur.dailyMarks ?? {}) };
      const oldMark = marks[markKey];

      // Cycle: empty -> 'u' (غياب غير مبرر) -> 'j' (غياب مبرر) -> 'l' (تأخر) -> empty
      if (!oldMark) {
        marks[markKey] = 'u';
      } else if (oldMark === 'u') {
        marks[markKey] = 'j';
      } else if (oldMark === 'j') {
        marks[markKey] = 'l';
      } else {
        delete marks[markKey];
      }

      let uCount = 0;
      let jCount = 0;
      let lCount = 0;
      for (const v of Object.values(marks)) {
        if (v === 'u') uCount++;
        else if (v === 'j') jCount++;
        else if (v === 'l') lCount++;
      }

      return {
        ...prev,
        workingHalfDays: monthTotalHalfDays,
        entries: {
          ...prev.entries,
          [studentId]: {
            unjustifiedHalves: uCount,
            justifiedHalves: jCount,
            lateCount: lCount,
            dailyMarks: marks,
          },
        },
      };
    });
  };

  const handleClearMonth = () => {
    patchMonthData((prev) => ({
      ...prev,
      workingHalfDays: monthTotalHalfDays,
      entries: {},
    }));
    onNotify?.(`تم تصفير السجل الشهري لشهر ${monthLabel}`, 'info');
  };

  const classStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students
      .filter((s) => (selectedClass ? s.className === selectedClass : true))
      .filter((s) => {
        if (!q) return true;
        return (
          `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
          s.massarCode.toLowerCase().includes(q)
        );
      });
  }, [students, selectedClass, searchTerm]);

  const classRegisterTotals = useMemo(() => {
    let uHalves = 0;
    let jHalves = 0;
    let lates = 0;
    for (const s of classStudents) {
      const e = getEntry(s.id);
      uHalves += e.unjustifiedHalves;
      jHalves += e.justifiedHalves;
      lates += e.lateCount ?? 0;
    }
    const totalHalves = uHalves + jHalves;
    const possible = classStudents.length * monthTotalHalfDays;
    const pct = possible > 0 ? (totalHalves / possible) * 100 : 0;
    return { uHalves, jHalves, totalHalves, lates, pct };
  }, [classStudents, currentMonthData.entries, monthTotalHalfDays]);

  const classSummaryRows = useMemo(() => {
    return classes.map((cls) => {
      const clsStudents = students.filter((s) => s.className === cls);
      const count = clsStudents.length;
      const possible = count * monthTotalHalfDays;
      let uHalves = 0;
      let jHalves = 0;
      let lates = 0;

      for (const s of clsStudents) {
        const e = currentMonthData.entries[s.id];
        if (e) {
          uHalves += e.unjustifiedHalves;
          jHalves += e.justifiedHalves;
          lates += e.lateCount ?? 0;
        }
      }

      const totalHalves = uHalves + jHalves;
      const absencePct = possible > 0 ? (totalHalves / possible) * 100 : 0;
      const attendancePct = Math.max(0, 100 - absencePct);

      return {
        className: cls,
        studentCount: count,
        uHalves,
        jHalves,
        totalHalves,
        lates,
        absencePct,
        attendancePct,
      };
    });
  }, [classes, students, currentMonthData.entries, monthTotalHalfDays]);

  const schoolTotals = useMemo(() => {
    const studentCount = students.length;
    const possible = studentCount * monthTotalHalfDays;
    const uHalves = classSummaryRows.reduce((acc, r) => acc + r.uHalves, 0);
    const jHalves = classSummaryRows.reduce((acc, r) => acc + r.jHalves, 0);
    const totalHalves = uHalves + jHalves;
    const lates = classSummaryRows.reduce((acc, r) => acc + r.lates, 0);
    const absencePct = possible > 0 ? (totalHalves / possible) * 100 : 0;
    const attendancePct = Math.max(0, 100 - absencePct);

    return {
      studentCount,
      uHalves,
      jHalves,
      totalHalves,
      lates,
      absencePct,
      attendancePct,
    };
  }, [students.length, monthTotalHalfDays, classSummaryRows]);

  const handleExportExcel = async () => {
    if (activeView === 'summary') {
      exportRowsToExcel(
        [
          ...classSummaryRows.map((r, idx) => ({
            'ر.ت': idx + 1,
            'القسم': r.className,
            'عدد التلاميذ': r.studentCount,
            'غياب غير مبرر (نصف يوم)': r.uHalves,
            'غياب مبرر (نصف يوم)': r.jHalves,
            'عدد الغياب (نصف يوم)': r.totalHalves,
            'عدد التأخرات': r.lates,
            'نسبة الغياب (%)': `${r.absencePct.toFixed(2)}%`,
            'نسبة المواظبة (%)': `${r.attendancePct.toFixed(2)}%`,
          })),
          {
            'ر.ت': '',
            'القسم': 'المجموع العام للمؤسسة',
            'عدد التلاميذ': schoolTotals.studentCount,
            'غياب غير مبرر (نصف يوم)': schoolTotals.uHalves,
            'غياب مبرر (نصف يوم)': schoolTotals.jHalves,
            'عدد الغياب (نصف يوم)': schoolTotals.totalHalves,
            'عدد التأخرات': schoolTotals.lates,
            'نسبة الغياب (%)': `${schoolTotals.absencePct.toFixed(2)}%`,
            'نسبة المواظبة (%)': `${schoolTotals.attendancePct.toFixed(2)}%`,
          },
        ],
        `ملخص_الغياب_${selectedMonth}`,
        `ملخص_الغياب_الشهري_${monthLabel}.xlsx`
      );
      return;
    }

    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportStyledMonthlyAbsenceExcel({
        students: classStudents,
        monthDays,
        entries: currentMonthData.entries,
        monthTotalHalfDays,
        selectedClass,
        monthLabel,
        selectedMonth,
        schoolInfo,
      });
      onNotify?.(`تم تصدير سجل قسم ${selectedClass} (${monthLabel}) في ملف Excel منسق بالشعار والألوان`, 'success');
    } catch {
      onNotify?.('حدث خطأ أثناء إنشاء ملف Excel المنسق.', 'info');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const weekendNums = new Set(
        monthDays.filter((wd) => wd.isWeekend).map((wd) => wd.day)
      );
      const { entriesByStudentId, matchedCount } = await parseMonthlyAbsenceRegisterExcel(
        file,
        students,
        weekendNums,
        selectedClass
      );

      if (matchedCount === 0) {
        onNotify?.(
          'لم يتم التعرف على أي تلميذ في الملف؛ تأكد من بقاء عمود «أسماء التلاميذ» كما تم تصديره.',
          'info'
        );
        return;
      }

      patchMonthData((prev) => ({
        ...prev,
        workingHalfDays: monthTotalHalfDays,
        entries: {
          ...prev.entries,
          ...entriesByStudentId,
        },
      }));

      setActiveView('register');
      onNotify?.(
        `تم استيراد وتعبئة السجل الشهري لـ ${matchedCount} تلميذ(ة) في شهر ${monthLabel} بنجاح`,
        'success'
      );
    } catch {
      onNotify?.('تعذر قراءة ملف Excel. تأكد من سلامة الملف وصيغته (.xlsx / .xls).', 'info');
    }
  };

  return (
    <ModuleModal
      title={t('monthlyAbsence')}
      subtitle={
        language === 'fr'
          ? `Registre mensuel des absences et retards par jour (matin / soir) — ${monthLabel} — ${schoolInfo.institution}`
          : `جدول تتبع غياب وتأخرات التلاميذ حسب الأيام (صباح ص / مساء م) لشهر ${monthLabel} — ${schoolInfo.institution}`
      }
      maxWidthClass="max-w-7xl"
      onClose={onClose}
      onPrint={() =>
        printDocument({
          element: printAreaRef.current,
          title: `السجل_الشهري_للغياب_${selectedClass}_${monthLabel}`,
          landscape: activeView === 'register',
        })
      }
    >
      <div className="space-y-4">
        {/* Controls Toolbar */}
        <div className="no-print bg-white border border-slate-300 rounded p-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                <CalendarDays className="w-4 h-4 text-[#a4463f]" />
                <span>{isFr ? 'Mois :' : 'الشهر:'}</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-slate-300 rounded bg-white font-bold"
                >
                  {ACADEMIC_MONTHS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {formatMonthLabel(m.key, m.label)}
                    </option>
                  ))}
                </select>
              </label>

              {activeView === 'register' && (
                <>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <span>{isFr ? 'Classe :' : 'القسم:'}</span>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="px-3 py-1.5 text-sm border border-slate-300 rounded bg-white font-bold"
                    >
                      {classes.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="relative min-w-[180px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={isFr ? 'Rechercher un élève...' : 'بحث عن تلميذ...'}
                      className="w-full pr-8 pl-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleImportExcel}
                className="hidden"
              />
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                title="تصدير الجدول إلى Excel لتعبئته يدوياً ثم إعادة استيراده"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-sky-700 hover:bg-sky-800 text-white rounded cursor-pointer"
                title="استيراد ملف Excel بعد تعبئته لتحديث الجدول والنسب تلقائياً"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isFr ? 'Importer Excel' : 'استيراد Excel'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenParentContact?.(undefined, selectedClass)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-teal-700 hover:bg-teal-800 text-white rounded cursor-pointer shadow-xs"
                title={isFr ? 'Contacts avec les tuteurs' : 'سجل ومتابعة الاتصال بأولياء الأمور وتسجيل الاستجابة'}
              >
                <Phone className="w-3.5 h-3.5 text-teal-200" />
                <span>{isFr ? 'Contacts Tuteurs' : 'اتصال بالأولياء وتوثيق الرد'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  printDocument({
                    element: printAreaRef.current,
                    title: `السجل_الشهري_للغياب_${selectedClass}_${monthLabel}`,
                    landscape: activeView === 'register',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 border border-slate-900 rounded cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isFr ? 'Imprimer le registre' : 'طباعة السجل'}</span>
              </button>
              <button
                type="button"
                disabled={isExportingPdf}
                onClick={async () => {
                  if (isExportingPdf) return;
                  setIsExportingPdf(true);
                  const ok = await exportElementToPdf(
                    printAreaRef.current,
                    `السجل_الشهري_للغياب_${selectedClass}_${monthLabel}`,
                    { landscape: activeView === 'register' }
                  );
                  setIsExportingPdf(false);
                  if (ok) {
                    onNotify?.(
                      `تم إنشاء وتحميل ملف PDF لسجل ${selectedClass} (${monthLabel}) بنجاح`,
                      'success'
                    );
                  }
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-900 disabled:opacity-60 text-white rounded cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isExportingPdf ? (isFr ? 'Génération PDF...' : 'جاري إنشاء PDF...') : 'PDF'}</span>
              </button>
            </div>
          </div>

          {/* Sub-Tabs + Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveView('register')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded border cursor-pointer transition-colors ${
                  activeView === 'register'
                    ? 'bg-[#a4463f] text-white border-[#7e2822]'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <CalendarDays className="w-4 h-4" />
                <span>{isFr ? 'Registre mensuel (Élèves × Jours)' : 'السجل الشهري (التلاميذ × الأيام)'}</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView('summary')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded border cursor-pointer transition-colors ${
                  activeView === 'summary'
                    ? 'bg-[#a4463f] text-white border-[#7e2822]'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>ملخص نسب الأقسام (%)</span>
              </button>
            </div>

            {activeView === 'register' ? (
              <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1">
                  <span className="w-5 h-5 rounded bg-red-100 border border-red-400 text-red-800 inline-flex items-center justify-center">
                    غ
                  </span>
                  <span>غياب غير مبرر</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-5 h-5 rounded bg-sky-100 border border-sky-400 text-sky-800 inline-flex items-center justify-center">
                    م
                  </span>
                  <span>غياب مبرر</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-5 h-5 rounded bg-amber-100 border border-amber-500 text-amber-900 inline-flex items-center justify-center">
                    ت
                  </span>
                  <span>تأخر</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-5 h-5 rounded bg-slate-300 border border-slate-500 text-slate-700 inline-flex items-center justify-center">
                    ×
                  </span>
                  <span>السبت والأحد (لا دراسة)</span>
                </span>
                <button
                  type="button"
                  onClick={handleClearMonth}
                  className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer mr-2"
                >
                  تصفير شهر {monthLabel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleClearMonth}
                className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer"
              >
                تصفير شهر {monthLabel}
              </button>
            )}
          </div>
        </div>

        {/* Printable Sheet */}
        <div ref={printAreaRef} className="bg-white border-2 border-slate-800 rounded p-4 space-y-3">
          {/* Official Header with Centered Emblem */}
          <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-2 text-xs font-bold border-b-2 border-slate-800 pb-3">
            <div className="text-right space-y-0.5">
              <div>المملكة المغربية</div>
              <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
              <div className="text-slate-600 font-semibold">
                {schoolInfo.academy} — {schoolInfo.directorate}
              </div>
              <div className="text-[#a4463f]">{schoolInfo.institution}</div>
            </div>

            <div className="flex flex-col items-center text-center gap-1">
              <img
                src={schoolInfo.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
                alt="شعار المملكة / المؤسسة"
                className="h-12 w-auto object-contain"
              />
              <div className="text-sm sm:text-base font-extrabold text-slate-900">
                {activeView === 'register'
                  ? `السجل الشهري للغياب والتأخرات — قسم: ${selectedClass}`
                  : 'ملخص نسب الغياب والتأخرات الشهرية حسب الأقسام'}
              </div>
              <div className="text-[11px] text-[#a4463f]">
                شهر: {monthLabel} · الموسم الدراسي: {schoolInfo.academicYear}
              </div>
            </div>

            <div className="text-left space-y-0.5 tabular-nums text-[11px]">
              <div className="text-blue-900 font-semibold text-[10px]">ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ</div>
              <div className="text-blue-900 font-semibold text-[10px]">ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵓⵙⴳⵎⵉ ⴰⵏⴰⵎⵓⵔ</div>
              {activeView === 'register' ? (
                <>
                  <div>عدد التلاميذ: {classStudents.length}</div>
                  <div>نسبة غياب القسم: {classRegisterTotals.pct.toFixed(2)}%</div>
                </>
              ) : (
                <>
                  <div>إجمالي التلاميذ: {schoolTotals.studentCount}</div>
                  <div>نسبة الغياب العامة: {schoolTotals.absencePct.toFixed(2)}%</div>
                </>
              )}
            </div>
          </div>

          {/* PRIMARY VIEW: Student Names Column | Days Columns | Total Absences | Total Lates | % */}
          {activeView === 'register' && (
            <div className="overflow-x-auto max-h-[58vh] border border-slate-400">
              <table className="min-w-[1040px] w-full table-fixed text-[10px] text-center border-collapse">
                <thead className="bg-slate-100 sticky top-0 z-20">
                  <tr>
                    <th
                      className="p-0.5 border border-slate-400 bg-slate-100 w-6 text-[9px]"
                      rowSpan={2}
                    >
                      ر.ت
                    </th>
                    <th
                      className="px-1.5 py-1 border border-slate-400 bg-slate-100 text-right w-[115px] sticky right-0 z-30 shadow-[-2px_0_4px_rgba(0,0,0,0.06)] text-[10px]"
                      rowSpan={2}
                    >
                      أسماء التلاميذ
                    </th>
                    {monthDays.map((wd) => (
                      <th
                        key={wd.day}
                        colSpan={2}
                        title={wd.isWeekend ? `${wd.shortWeekday} ${wd.day} — عطلة نهاية الأسبوع` : undefined}
                        className={`p-0 border border-slate-400 w-[26px] ${
                          wd.isWeekend ? 'bg-slate-300 text-slate-700' : ''
                        }`}
                      >
                        <div
                          className={`tabular-nums font-extrabold text-[10px] leading-tight ${
                            wd.isWeekend ? 'text-slate-700' : 'text-slate-900'
                          }`}
                        >
                          {wd.day}
                        </div>
                        <div
                          className={`text-[8px] leading-none pb-0.5 ${
                            wd.isWeekend ? 'text-slate-600 font-bold' : 'text-slate-500 font-normal'
                          }`}
                        >
                          {wd.shortWeekday}
                        </div>
                      </th>
                    ))}
                    <th
                      className="p-0.5 border border-slate-400 bg-red-50 text-red-900 w-[52px] text-[9px]"
                      rowSpan={2}
                    >
                      عدد الغياب
                    </th>
                    <th
                      className="p-0.5 border border-slate-400 bg-amber-50 text-amber-900 w-[48px] text-[9px]"
                      rowSpan={2}
                    >
                      التأخرات
                    </th>
                    <th
                      className="p-0.5 border border-slate-400 bg-slate-200 text-slate-900 w-[48px] text-[9px]"
                      rowSpan={2}
                    >
                      النسبة %
                    </th>
                  </tr>
                  <tr className="bg-slate-50">
                    {monthDays.map((wd) => (
                      <React.Fragment key={wd.day}>
                        <th
                          className={`p-0 border border-slate-300 text-[8px] leading-tight h-4 ${
                            wd.isWeekend
                              ? 'bg-slate-300/90 text-slate-600'
                              : 'text-slate-600'
                          }`}
                        >
                          ص
                        </th>
                        <th
                          className={`p-0 border border-slate-300 text-[8px] leading-tight h-4 ${
                            wd.isWeekend
                              ? 'bg-slate-300/90 text-slate-600'
                              : 'text-slate-600'
                          }`}
                        >
                          م
                        </th>
                      </React.Fragment>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {classStudents.map((s, idx) => {
                    const entry = getEntry(s.id);
                    const marks = entry.dailyMarks ?? {};
                    const totalHalves = entry.unjustifiedHalves + entry.justifiedHalves;
                    const lates = entry.lateCount ?? 0;
                    const pct = (totalHalves / monthTotalHalfDays) * 100;

                    return (
                      <tr key={s.id} className="hover:bg-slate-50/90">
                        <td className="p-0.5 border border-slate-300 tabular-nums text-[9px] text-slate-500 bg-white">
                          {idx + 1}
                        </td>
                        <td
                          title={`${s.lastName} ${s.firstName} — مسار: ${s.massarCode}`}
                          className="px-1.5 py-1 border border-slate-300 text-right font-bold bg-white sticky right-0 z-10 shadow-[-2px_0_4px_rgba(0,0,0,0.04)] truncate"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="truncate">
                              {s.lastName} {s.firstName}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenParentContact?.(s.id, selectedClass);
                              }}
                              className="no-print p-0.5 rounded hover:bg-emerald-100 text-slate-400 hover:text-emerald-700 transition-colors"
                              title={
                                isFr
                                  ? 'Contacter le tuteur et enregistrer la réponse'
                                  : 'الاتصال بولي الأمر وتدوين الاستجابة'
                              }
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                        {monthDays.map((wd) => {
                          if (wd.isWeekend) {
                            return (
                              <React.Fragment key={wd.day}>
                                <td
                                  title={`${wd.shortWeekday} ${wd.day} — عطلة نهاية الأسبوع (لا توجد دراسة)`}
                                  className="p-0 border border-slate-300 bg-slate-200/95 text-slate-400 select-none"
                                />
                                <td
                                  title={`${wd.shortWeekday} ${wd.day} — عطلة نهاية الأسبوع (لا توجد دراسة)`}
                                  className="p-0 border border-slate-300 bg-slate-200/95 text-slate-400 select-none"
                                />
                              </React.Fragment>
                            );
                          }

                          const am = marks[`${wd.dayPadded}-AM`];
                          const pm = marks[`${wd.dayPadded}-PM`];

                          const cellStyle = (mark?: 'u' | 'j' | 'l') =>
                            mark === 'u'
                              ? 'bg-red-100 text-red-800'
                              : mark === 'j'
                              ? 'bg-sky-100 text-sky-800'
                              : mark === 'l'
                              ? 'bg-amber-100 text-amber-900'
                              : 'hover:bg-slate-100 text-slate-300';

                          const cellLabel = (mark?: 'u' | 'j' | 'l') =>
                            mark === 'u' ? 'غ' : mark === 'j' ? 'م' : mark === 'l' ? 'ت' : '';

                          return (
                            <React.Fragment key={wd.day}>
                              <td
                                onClick={() => cycleDailyMark(s.id, wd.dayPadded, 'AM')}
                                title={`${s.lastName} ${s.firstName} — يوم ${wd.day} صباحاً (انقر للتبديل: غ / م / ت)`}
                                className={`p-0 border border-slate-300 cursor-pointer select-none font-extrabold text-[9px] leading-none h-6 ${cellStyle(
                                  am
                                )}`}
                              >
                                {cellLabel(am)}
                              </td>
                              <td
                                onClick={() => cycleDailyMark(s.id, wd.dayPadded, 'PM')}
                                title={`${s.lastName} ${s.firstName} — يوم ${wd.day} مساءً (انقر للتبديل: غ / م / ت)`}
                                className={`p-0 border border-slate-300 cursor-pointer select-none font-extrabold text-[9px] leading-none h-6 ${cellStyle(
                                  pm
                                )}`}
                              >
                                {cellLabel(pm)}
                              </td>
                            </React.Fragment>
                          );
                        })}

                        {/* Last Columns: Absences Count, Lateness Count, Absence % */}
                        <td className="p-1 border border-slate-300 font-extrabold tabular-nums bg-red-50/60 text-red-900">
                          <div>{totalHalves}</div>
                          {totalHalves > 0 && (
                            <div className="text-[9px] font-normal text-slate-600">
                              غ:{entry.unjustifiedHalves} · م:{entry.justifiedHalves}
                            </div>
                          )}
                        </td>
                        <td className="p-1 border border-slate-300 font-extrabold tabular-nums bg-amber-50/70 text-amber-900">
                          {lates}
                        </td>
                        <td
                          className={`p-1 border border-slate-300 font-extrabold tabular-nums ${
                            pct >= 15
                              ? 'bg-red-100 text-red-800'
                              : pct >= 8
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-50 text-slate-800'
                          }`}
                          dir="ltr"
                        >
                          {pct.toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}

                  {/* Class Totals Row */}
                  <tr className="bg-amber-100/80 font-extrabold border-t-2 border-slate-600">
                    <td className="p-1.5 border border-slate-400" colSpan={2}>
                      مجموع القسم ({classStudents.length} تلميذ)
                    </td>
                    <td
                      className="p-1.5 border border-slate-400 text-center text-[10px] text-slate-600"
                      colSpan={monthDays.length * 2}
                    >
                      انقر على أي خانة يوم دراسة (ص / م) لتسجيل: غ (غياب غير مبرر) · م (غياب مبرر) · ت (تأخر) — الأعمدة المظللة: السبت والأحد
                    </td>
                    <td className="p-1.5 border border-slate-400 tabular-nums text-red-900">
                      {classRegisterTotals.totalHalves}
                    </td>
                    <td className="p-1.5 border border-slate-400 tabular-nums text-amber-900">
                      {classRegisterTotals.lates}
                    </td>
                    <td className="p-1.5 border border-slate-400 tabular-nums text-slate-900" dir="ltr">
                      {classRegisterTotals.pct.toFixed(2)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* SECONDARY VIEW: Class Summary Percentages */}
          {activeView === 'summary' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs sm:text-sm text-right border-collapse">
                <thead className="bg-slate-100 border-b-2 border-slate-400">
                  <tr>
                    <th className="p-2.5 border border-slate-300">القسم</th>
                    <th className="p-2.5 border border-slate-300 text-center">التلاميذ</th>
                    <th className="p-2.5 border border-slate-300 text-center text-red-800">
                      غياب غير مبرر (نصف يوم)
                    </th>
                    <th className="p-2.5 border border-slate-300 text-center text-sky-800">
                      غياب مبرر (نصف يوم)
                    </th>
                    <th className="p-2.5 border border-slate-300 text-center">
                      عدد الغياب (نصف يوم)
                    </th>
                    <th className="p-2.5 border border-slate-300 text-center text-amber-900">
                      عدد التأخرات
                    </th>
                    <th className="p-2.5 border border-slate-300 text-center bg-red-50 text-red-900">
                      نسبة الغياب (%)
                    </th>
                    <th className="p-2.5 border border-slate-300 text-center bg-emerald-50 text-emerald-900">
                      نسبة المواظبة (%)
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {classSummaryRows.map((row) => (
                    <tr
                      key={row.className}
                      onClick={() => {
                        setSelectedClass(row.className);
                        setActiveView('register');
                      }}
                      title="انقر لفتح سجل أيام هذا القسم"
                      className="border-b border-slate-200 hover:bg-amber-50/70 cursor-pointer"
                    >
                      <td className="p-2.5 border border-slate-300 font-bold text-slate-900">
                        {row.className}
                      </td>
                      <td className="p-2.5 border border-slate-300 text-center tabular-nums">
                        {row.studentCount}
                      </td>
                      <td className="p-2.5 border border-slate-300 text-center tabular-nums font-bold text-red-700">
                        {row.uHalves}
                      </td>
                      <td className="p-2.5 border border-slate-300 text-center tabular-nums font-bold text-sky-700">
                        {row.jHalves}
                      </td>
                      <td className="p-2.5 border border-slate-300 text-center tabular-nums font-extrabold">
                        {row.totalHalves}
                      </td>
                      <td className="p-2.5 border border-slate-300 text-center tabular-nums font-bold text-amber-800">
                        {row.lates}
                      </td>
                      <td
                        className={`p-2.5 border border-slate-300 text-center tabular-nums font-extrabold ${
                          row.absencePct >= 5
                            ? 'bg-red-50 text-red-700'
                            : 'text-slate-900'
                        }`}
                        dir="ltr"
                      >
                        {row.absencePct.toFixed(2)}%
                      </td>
                      <td
                        className="p-2.5 border border-slate-300 text-center tabular-nums font-extrabold text-emerald-800 bg-emerald-50/50"
                        dir="ltr"
                      >
                        {row.attendancePct.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-amber-100/80 font-extrabold border-t-2 border-slate-600">
                    <td className="p-2.5 border border-slate-400">المجموع العام للمؤسسة</td>
                    <td className="p-2.5 border border-slate-400 text-center tabular-nums">
                      {schoolTotals.studentCount}
                    </td>
                    <td className="p-2.5 border border-slate-400 text-center tabular-nums text-red-800">
                      {schoolTotals.uHalves}
                    </td>
                    <td className="p-2.5 border border-slate-400 text-center tabular-nums text-sky-800">
                      {schoolTotals.jHalves}
                    </td>
                    <td className="p-2.5 border border-slate-400 text-center tabular-nums">
                      {schoolTotals.totalHalves}
                    </td>
                    <td className="p-2.5 border border-slate-400 text-center tabular-nums text-amber-900">
                      {schoolTotals.lates}
                    </td>
                    <td
                      className="p-2.5 border border-slate-400 text-center tabular-nums text-red-900"
                      dir="ltr"
                    >
                      {schoolTotals.absencePct.toFixed(2)}%
                    </td>
                    <td
                      className="p-2.5 border border-slate-400 text-center tabular-nums text-emerald-900"
                      dir="ltr"
                    >
                      {schoolTotals.attendancePct.toFixed(2)}%
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Print Signatures Footer */}
          <div className="pt-5 flex justify-between text-xs font-bold border-t border-slate-300">
            <div className="space-y-5">
              <div>توقيع وخاتم الحارس العام للخارجية:</div>
              <div className="text-slate-500">{schoolInfo.supervisorName || '.......................'}</div>
            </div>
            <div className="space-y-5 text-left">
              <div>توقيع وخاتم مدير(ة) المؤسسة:</div>
              <div className="text-slate-500">{schoolInfo.directorName || '.......................'}</div>
            </div>
          </div>
        </div>
      </div>
    </ModuleModal>
  );
};
