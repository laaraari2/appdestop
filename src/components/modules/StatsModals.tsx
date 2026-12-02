import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Minus,
  AlertCircle,
  CalendarDays,
  Clock,
  Printer,
  Search,
  FileText,
  Users,
} from 'lucide-react';
import type {
  EntryPermission,
  MonthlyAbsenceStore,
  Student,
  StudentBehaviorRecord,
} from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import {
  buildMoroccanAdministrativeHeader,
  printDocument,
} from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

/* 3. إحصاء التلاميذ */
export const StudentStatsModule: React.FC<{
  students: Student[];
  onClose: () => void;
}> = ({ students, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const [selectedLevel, setSelectedLevel] = useState('الكل');

  const levels = useMemo(
    () => ['الكل', ...Array.from(new Set(students.map((s) => s.level)))],
    [students]
  );

  const classStats = useMemo(() => {
    const map = new Map<
      string,
      {
        className: string;
        level: string;
        total: number;
        males: number;
        females: number;
        repeaters: number;
        incoming: number;
        outgoing: number;
        dropouts: number;
      }
    >();

    for (const s of students) {
      if (selectedLevel !== 'الكل' && s.level !== selectedLevel) continue;
      if (!map.has(s.className)) {
        map.set(s.className, {
          className: s.className,
          level: s.level,
          total: 0,
          males: 0,
          females: 0,
          repeaters: 0,
          incoming: 0,
          outgoing: 0,
          dropouts: 0,
        });
      }
      const item = map.get(s.className)!;
      item.total++;
      if (s.gender === 'ذكر') item.males++;
      else item.females++;
      if (s.repeater) item.repeaters++;
      if (s.status === 'وافد') item.incoming++;
      if (s.status === 'مغادر') item.outgoing++;
      if (s.status === 'منقطع') item.dropouts++;
    }

    return Array.from(map.values());
  }, [students, selectedLevel]);

  const totals = useMemo(
    () =>
      classStats.reduce(
        (acc, c) => ({
          total: acc.total + c.total,
          males: acc.males + c.males,
          females: acc.females + c.females,
          repeaters: acc.repeaters + c.repeaters,
          incoming: acc.incoming + c.incoming,
          outgoing: acc.outgoing + c.outgoing,
          dropouts: acc.dropouts + c.dropouts,
        }),
        { total: 0, males: 0, females: 0, repeaters: 0, incoming: 0, outgoing: 0, dropouts: 0 }
      ),
    [classStats]
  );

  return (
    <ModuleModal
      title={t('studentStats')}
      subtitle={
        language === 'fr'
          ? "Statistiques globales par classe, genre, redoublement et situation"
          : 'الإحصاء التربوي العام حسب الأقسام، الجنس، التكرار، والوضعية'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Top KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Classes' : 'عدد الأقسام'}</div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{classStats.length}</div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Total Général' : 'المجموع العام'}</div>
            <div className="text-2xl font-extrabold text-red-700 tabular-nums">{totals.total}</div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Garçons' : 'الذكور'}</div>
            <div className="text-2xl font-extrabold text-blue-800 tabular-nums">{totals.males}</div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Filles' : 'الإناث'}</div>
            <div className="text-2xl font-extrabold text-rose-700 tabular-nums">{totals.females}</div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? '% Filles' : 'نسبة الإناث'}</div>
            <div className="text-2xl font-extrabold text-emerald-700 tabular-nums">
              {totals.total > 0 ? Math.round((totals.females / totals.total) * 100) : 0}%
            </div>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-3 border border-slate-300 rounded">
          <div className="flex items-center gap-2">
            {levels.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSelectedLevel(lvl)}
                className={`px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${selectedLevel === lvl
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                  }`}
              >
                {lvl === 'الكل' ? (isFr ? 'Tous les niveaux' : 'الكل') : lvl}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                classStats.map((c) => ({
                  [isFr ? 'Classe' : 'القسم']: c.className,
                  [isFr ? 'Niveau' : 'المستوى']: c.level,
                  [isFr ? 'Total' : 'المجموع']: c.total,
                  [isFr ? 'Garçons' : 'الذكور']: c.males,
                  [isFr ? 'Filles' : 'الإناث']: c.females,
                  [isFr ? 'Redoublants' : 'المكررون']: c.repeaters,
                  [isFr ? 'Arrivants' : 'الوافدون']: c.incoming,
                  [isFr ? 'Partants' : 'المغادرون']: c.outgoing,
                  [isFr ? 'Décrochés' : 'المنقطعون']: c.dropouts,
                })),
                isFr ? 'Stats_Eleves' : 'إحصاء_التلاميذ',
                isFr ? 'Statistiques_eleves.xlsx' : 'إحصاء_تلاميذ_المؤسسة.xlsx'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isFr ? 'Exporter les statistiques' : 'تصدير جدول الإحصاء'}</span>
          </button>
        </div>

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
            <thead className="bg-slate-100 border-b border-slate-300">
              <tr>
                <th className="p-2.5">{isFr ? 'Classe' : 'القسم'}</th>
                <th className="p-2.5">{isFr ? 'Niveau' : 'المستوى'}</th>
                <th className="p-2.5">{isFr ? 'Total' : 'المجموع'}</th>
                <th className="p-2.5">{isFr ? 'Garçons' : 'الذكور'}</th>
                <th className="p-2.5">{isFr ? 'Filles' : 'الإناث'}</th>
                <th className="p-2.5">{isFr ? 'Redoublants' : 'المكررون'}</th>
                <th className="p-2.5">{isFr ? 'Arrivant' : 'وافد'}</th>
                <th className="p-2.5">{isFr ? 'Partant' : 'مغادر'}</th>
                <th className="p-2.5">{isFr ? 'Décroché' : 'منقطع'}</th>
              </tr>
            </thead>
            <tbody>
              {classStats.map((c) => (
                <tr key={c.className} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2.5 font-bold">{c.className}</td>
                  <td className="p-2.5 text-slate-600">{c.level}</td>
                  <td className="p-2.5 font-extrabold tabular-nums text-red-700">{c.total}</td>
                  <td className="p-2.5 tabular-nums text-blue-800">{c.males}</td>
                  <td className="p-2.5 tabular-nums text-rose-700">{c.females}</td>
                  <td className="p-2.5 tabular-nums">{c.repeaters}</td>
                  <td className="p-2.5 tabular-nums">{c.incoming}</td>
                  <td className="p-2.5 tabular-nums">{c.outgoing}</td>
                  <td className="p-2.5 tabular-nums">{c.dropouts}</td>
                </tr>
              ))}
              <tr className="bg-amber-50 font-extrabold border-t-2 border-slate-400">
                <td className="p-2.5" colSpan={2}>
                  {isFr ? 'TOTAL GÉNÉRAL' : 'المجموع الإجمالي'}
                </td>
                <td className="p-2.5 tabular-nums text-red-700">{totals.total}</td>
                <td className="p-2.5 tabular-nums text-blue-800">{totals.males}</td>
                <td className="p-2.5 tabular-nums text-rose-700">{totals.females}</td>
                <td className="p-2.5 tabular-nums">{totals.repeaters}</td>
                <td className="p-2.5 tabular-nums">{totals.incoming}</td>
                <td className="p-2.5 tabular-nums">{totals.outgoing}</td>
                <td className="p-2.5 tabular-nums">{totals.dropouts}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ModuleModal>
  );
};

/* 4. إحصاء غياب التلاميذ والتأخرات */
export const AbsenceStatsModule: React.FC<{
  students: Student[];
  monthlyAbsence?: MonthlyAbsenceStore;
  entryPermissions?: EntryPermission[];
  behaviorRecords?: StudentBehaviorRecord[];
  onUpdateStudent: (updated: Student) => void;
  onOpenMonthlyAbsence?: () => void;
  onOpenBehaviorRegister?: (student?: Student) => void;
  onQuickEntryPermission?: (student: Student) => void;
  onClose: () => void;
}> = ({
  students,
  monthlyAbsence,
  entryPermissions,
  behaviorRecords,
  onUpdateStudent,
  onOpenMonthlyAbsence,
  onOpenBehaviorRegister,
  onQuickEntryPermission,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const classes = useMemo(
    () => ['الكل', ...Array.from(new Set(students.map((s) => s.className)))],
    [students]
  );
  const [selectedClass, setSelectedClass] = useState('الكل');
  const [minHours, setMinHours] = useState(0);
  const [onlyDelays, setOnlyDelays] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [referenceHours, setReferenceHours] = useState(120);

  // Compute delays for each student from student.delaysCount + permissions + monthlyAbsence
  const getStudentDelays = (student: Student): number => {
    return student.delaysCount ?? 0;
  };

  const filtered = useMemo(() => {
    return students
      .filter((s) => selectedClass === 'الكل' || s.className === selectedClass)
      .filter((s) => s.unjustifiedHours + s.justifiedHours >= minHours)
      .filter((s) => (!onlyDelays ? true : (s.delaysCount ?? 0) > 0))
      .filter((s) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase().trim();
        const full = `${s.lastName} ${s.firstName}`.toLowerCase();
        return full.includes(q) || s.massarCode.toLowerCase().includes(q);
      })
      .sort((a, b) => {
        const totalA = a.unjustifiedHours + a.justifiedHours + (a.delaysCount ?? 0) * 0.5;
        const totalB = b.unjustifiedHours + b.justifiedHours + (b.delaysCount ?? 0) * 0.5;
        return totalB - totalA;
      });
  }, [students, selectedClass, minHours, onlyDelays, searchQuery]);

  const totalJustified = useMemo(
    () => filtered.reduce((acc, s) => acc + s.justifiedHours, 0),
    [filtered]
  );
  const totalUnjustified = useMemo(
    () => filtered.reduce((acc, s) => acc + s.unjustifiedHours, 0),
    [filtered]
  );
  const totalDelays = useMemo(
    () => filtered.reduce((acc, s) => acc + (s.delaysCount ?? 0), 0),
    [filtered]
  );
  const alertedCount = useMemo(
    () =>
      filtered.filter(
        (s) => s.unjustifiedHours >= 6 || (s.delaysCount ?? 0) >= 4
      ).length,
    [filtered]
  );

  const adjustHours = (student: Student, type: 'justified' | 'unjustified', delta: number) => {
    const nextJustified =
      type === 'justified' ? Math.max(0, student.justifiedHours + delta) : student.justifiedHours;
    const nextUnjustified =
      type === 'unjustified' ? Math.max(0, student.unjustifiedHours + delta) : student.unjustifiedHours;
    onUpdateStudent({
      ...student,
      justifiedHours: nextJustified,
      unjustifiedHours: nextUnjustified,
    });
  };

  const adjustDelays = (student: Student, delta: number) => {
    const current = student.delaysCount ?? 0;
    const nextDelays = Math.max(0, current + delta);
    onUpdateStudent({
      ...student,
      delaysCount: nextDelays,
    });
  };

  const getAdministrativeMeasure = (unjustified: number, delays: number) => {
    if (unjustified >= 10 || delays >= 8) {
      return {
        label: isFr ? 'Conseil de discipline' : 'مجلس الانضباط',
        color: 'text-rose-900 bg-rose-100 border-rose-300 font-extrabold',
      };
    }
    if (unjustified >= 6 || delays >= 4) {
      return {
        label: isFr ? 'Convocation du tuteur' : 'استدعاء ولي الأمر',
        color: 'text-red-700 bg-red-50 border-red-200 font-bold',
      };
    }
    if (unjustified >= 4 || delays >= 3) {
      return {
        label: isFr ? 'Premier avertissement' : 'إنذار أول',
        color: 'text-amber-800 bg-amber-50 border-amber-200 font-bold',
      };
    }
    if (unjustified >= 2 || delays >= 1) {
      return {
        label: isFr ? 'Mise en garde' : 'تنبيه شفهي',
        color: 'text-blue-700 bg-blue-50 border-blue-200 font-semibold',
      };
    }
    return {
      label: isFr ? 'Normal' : 'عادي',
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    };
  };

  const handlePrintStats = () => {
    const headerHtml = buildMoroccanAdministrativeHeader(
      isFr ? 'ÉTAT STATISTIQUE DES ABSENCES ET RETARDS' : 'إحصاء غياب وتأخرات التلاميذ',
      { language: isFr ? 'fr' : 'ar' }
    );

    const rowsHtml = filtered
      .map((s, idx) => {
        const total = s.unjustifiedHours + s.justifiedHours;
        const delays = s.delaysCount ?? 0;
        const pct = referenceHours > 0 ? ((total / referenceHours) * 100).toFixed(1) : '0';
        const measure = getAdministrativeMeasure(s.unjustifiedHours, delays);
        return `
          <tr style="border-bottom: 1px solid #cbd5e1; font-size: 11.5px;">
            <td style="padding: 5px; text-align: center;">${idx + 1}</td>
            <td style="padding: 5px; font-weight: bold;">${s.lastName} ${s.firstName}</td>
            <td style="padding: 5px; text-align: center; font-family: monospace;">${s.massarCode}</td>
            <td style="padding: 5px; text-align: center;">${s.className}</td>
            <td style="padding: 5px; text-align: center; color: #b91c1c; font-weight: bold;">${s.unjustifiedHours} h</td>
            <td style="padding: 5px; text-align: center; color: #1e40af;">${s.justifiedHours} h</td>
            <td style="padding: 5px; text-align: center; font-weight: bold;">${total} h</td>
            <td style="padding: 5px; text-align: center; color: #b45309; font-weight: bold;">${delays}</td>
            <td style="padding: 5px; text-align: center; font-weight: bold;">${pct}%</td>
            <td style="padding: 5px; text-align: center;">${measure.label}</td>
            <td style="padding: 5px; text-align: center; font-family: monospace;">${s.guardianPhone || '-'}</td>
          </tr>
        `;
      })
      .join('');

    const contentHtml = `
      ${headerHtml}
      <div style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin-top: 15px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; font-size: 12px; font-weight: bold;">
          <div>${isFr ? `Classe : ${selectedClass}` : `القسم: ${selectedClass}`}</div>
          <div>${isFr ? `Effectif : ${filtered.length} élève(s)` : `العدد الإجمالي: ${filtered.length} تلميذ(ة)`}</div>
        </div>

        <table style="width: 100%; border-collapse: collapse; text-align: ${isFr ? 'left' : 'right'}; font-size: 11.5px;">
          <thead>
            <tr style="background-color: #f1f5f9; border-top: 1.5px solid #0f172a; border-bottom: 1.5px solid #0f172a;">
              <th style="padding: 6px; text-align: center;">N°</th>
              <th style="padding: 6px;">${isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Code Massar' : 'رقم مسار'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Classe' : 'القسم'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Non justifié' : 'غير مبرر'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Justifié' : 'مبرر'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Total' : 'المجموع'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Retards' : 'تأخرات'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? '% Absence' : 'نسبة الغياب'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Mesure' : 'الإجراء الإداري'}</th>
              <th style="padding: 6px; text-align: center;">${isFr ? 'Tél Tuteur' : 'هاتف الولي'}</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="11" style="text-align: center; padding: 20px; color: #64748b;">${isFr ? 'Aucun résultat' : 'لا توجد معطيات'}</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    const printContainer = document.createElement('div');
    printContainer.innerHTML = contentHtml;
    printDocument({
      element: printContainer,
      title: isFr ? 'Statistiques_Absences_Retards' : 'إحصاء_الغياب_والتأخرات',
      landscape: true,
    });
  };

  return (
    <ModuleModal
      title={t('absenceStats')}
      subtitle={
        isFr
          ? 'Statistiques d’absences, suivi des retards, pourcentages et interconnexion avec la discipline'
          : 'إحصاء ساعات الغياب، ضبط عدد التأخرات، النسبة المئوية، والربط المباشر مع سجل السلوك وأذونات الدخول'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-300 p-3 rounded shadow-xs">
            <div className="text-xs text-slate-500">
              {isFr ? 'Total non justifié' : 'مجموع الغياب غير المبرر'}
            </div>
            <div className="text-2xl font-black text-red-700 tabular-nums mt-1">
              {totalUnjustified} <span className="text-sm font-normal text-slate-600">{isFr ? 'h' : 'ساعة'}</span>
            </div>
          </div>

          <div className="bg-white border border-slate-300 p-3 rounded shadow-xs">
            <div className="text-xs text-slate-500">
              {isFr ? 'Total justifié' : 'مجموع الغياب المبرر'}
            </div>
            <div className="text-2xl font-black text-blue-800 tabular-nums mt-1">
              {totalJustified} <span className="text-sm font-normal text-slate-600">{isFr ? 'h' : 'ساعة'}</span>
            </div>
          </div>

          <div className="bg-white border border-amber-200 bg-amber-50/30 p-3 rounded shadow-xs">
            <div className="text-xs text-amber-800 font-semibold">
              {isFr ? 'Total des retards' : 'مجموع التأخرات'}
            </div>
            <div className="text-2xl font-black text-amber-700 tabular-nums mt-1">
              {totalDelays} <span className="text-sm font-normal text-slate-600">{isFr ? 'fois' : 'تأخر'}</span>
            </div>
          </div>

          <div className="bg-white border border-rose-200 bg-rose-50/30 p-3 rounded shadow-xs">
            <div className="text-xs text-rose-800 font-semibold">
              {isFr ? 'Cas à surveiller (≥ 6h ou ≥ 4 retards)' : 'حالات تستوجب الإجراء (≥ 6س أو ≥ 4 تأخر)'}
            </div>
            <div className="text-2xl font-black text-rose-700 tabular-nums mt-1">
              {alertedCount} <span className="text-sm font-normal text-slate-600">{isFr ? 'élève(s)' : 'تلميذ(ة)'}</span>
            </div>
          </div>
        </div>

        {/* Action & Filter Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-white p-3.5 border border-slate-300 rounded shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute top-2.5 start-2.5" />
              <input
                type="text"
                placeholder={isFr ? 'Élève / Massar...' : 'بحث بالاسم أو مسار...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ps-7 pe-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded w-36 sm:w-48"
              />
            </div>

            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white font-semibold"
            >
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c === 'الكل' ? (isFr ? 'Toutes les classes' : 'جميع الأقسام') : c}
                </option>
              ))}
            </select>

            <select
              value={minHours}
              onChange={(e) => setMinHours(Number(e.target.value))}
              className="px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white"
            >
              <option value={0}>{isFr ? 'Toutes les heures' : 'كل ساعات الغياب'}</option>
              <option value={2}>{isFr ? 'Absence ≥ 2 h' : 'غياب ≥ ساعتين'}</option>
              <option value={6}>{isFr ? 'Absence ≥ 6 h (Cas préoccupants)' : 'غياب ≥ 6 ساعات'}</option>
              <option value={10}>{isFr ? 'Absence ≥ 10 h' : 'غياب ≥ 10 ساعات'}</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer bg-slate-50 px-2.5 py-1.5 rounded border border-slate-200">
              <input
                type="checkbox"
                checked={onlyDelays}
                onChange={(e) => setOnlyDelays(e.target.checked)}
                className="rounded border-slate-300 text-amber-600 focus:ring-0"
              />
              <span>{isFr ? 'Ayant des retards' : 'المتأخرون فقط'}</span>
            </label>

            <div className="inline-flex items-center gap-1 text-xs text-slate-600">
              <span>{isFr ? 'Base de calcul :' : 'القاعدة :'}</span>
              <select
                value={referenceHours}
                onChange={(e) => setReferenceHours(Number(e.target.value))}
                className="px-1.5 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                title={isFr ? 'Nombre d’heures de référence pour le pourcentage' : 'عدد الساعات المعتمد لحساب النسبة المئوية'}
              >
                <option value={100}>100 h</option>
                <option value={120}>120 h (~ شهر)</option>
                <option value={150}>150 h</option>
                <option value={200}>200 h</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenBehaviorRegister && (
              <button
                type="button"
                onClick={() => onOpenBehaviorRegister()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded cursor-pointer transition shadow-xs"
              >
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>{isFr ? 'Registre de discipline' : 'المواظبة والسلوك'}</span>
              </button>
            )}

            {onOpenMonthlyAbsence && (
              <button
                type="button"
                onClick={onOpenMonthlyAbsence}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#a4463f] hover:bg-[#8d3b35] text-white rounded cursor-pointer transition shadow-xs"
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>{isFr ? 'Registre mensuel' : 'السجل الشهري'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handlePrintStats}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-700 hover:bg-slate-800 text-white rounded cursor-pointer transition"
              title={isFr ? 'Imprimer l’état statistique' : 'طباعة الإحصاء'}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isFr ? 'Imprimer' : 'طباعة'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  filtered.map((s, idx) => {
                    const total = s.unjustifiedHours + s.justifiedHours;
                    const delays = s.delaysCount ?? 0;
                    const pct = referenceHours > 0 ? ((total / referenceHours) * 100).toFixed(1) : '0';
                    const measure = getAdministrativeMeasure(s.unjustifiedHours, delays);
                    return {
                      [isFr ? 'N°' : 'الرقم']: idx + 1,
                      [isFr ? 'Code Massar' : 'رقم مسار']: s.massarCode,
                      [isFr ? 'Nom complet' : 'الاسم الكامل']: `${s.lastName} ${s.firstName}`,
                      [isFr ? 'Classe' : 'القسم']: s.className,
                      [isFr ? 'Heures non justifiées' : 'ساعات غير مبررة']: s.unjustifiedHours,
                      [isFr ? 'Heures justifiées' : 'ساعات مبررة']: s.justifiedHours,
                      [isFr ? 'Total d’absence (h)' : 'مجموع الغياب (س)']: total,
                      [isFr ? 'Nombre de retards' : 'عدد التأخرات']: delays,
                      [isFr ? 'Pourcentage (%)' : 'النسبة المئوية (%)']: `${pct}%`,
                      [isFr ? 'Mesure administrative' : 'الإجراء الإداري']: measure.label,
                      [isFr ? 'Tél Tuteur' : 'هاتف الولي']: s.guardianPhone,
                    };
                  }),
                  isFr ? 'Statistiques_Absence_Retards' : 'إحصاء_الغياب_والتأخرات',
                  isFr ? 'Statistiques_absence_eleves.xlsx' : 'إحصاء_غياب_وتأخرات_التلاميذ.xlsx'
                )
              }
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          </div>
        </div>

        {/* Table of Absence, Delays and Percentages */}
        <div className="bg-white border border-slate-300 rounded overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-h-[52vh]">
            <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
              <thead className="bg-slate-100 border-b border-slate-300 sticky top-0 text-slate-700 font-bold">
                <tr>
                  <th className="p-2.5">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                  <th className="p-2.5">{isFr ? 'Classe' : 'القسم'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'Non justifié (h)' : 'غير مبرر (س)'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'Justifié (h)' : 'مبرر (س)'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'Total (h)' : 'المجموع (س)'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'التأخرات' : 'التأخرات'}</th>
                  <th className="p-2.5 text-center">{isFr ? '% الغياب' : 'نسبة الغياب %'}</th>
                  <th className="p-2.5">{isFr ? 'الإجراء الإداري' : 'الإجراء الإداري'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'إجراءات سريعة' : 'ربط وإجراء سريع'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.slice(0, 150).map((s) => {
                  const totalHours = s.unjustifiedHours + s.justifiedHours;
                  const delays = s.delaysCount ?? 0;
                  const pct = referenceHours > 0 ? ((totalHours / referenceHours) * 100).toFixed(1) : '0';
                  const measure = getAdministrativeMeasure(s.unjustifiedHours, delays);

                  return (
                    <tr key={s.id} className="hover:bg-slate-50 transition">
                      {/* Name & Massar */}
                      <td className="p-2.5 font-bold text-slate-900">
                        {s.lastName} {s.firstName}
                        <span className="block text-[11px] font-mono text-slate-500 font-normal">
                          {s.massarCode}
                        </span>
                      </td>

                      {/* Class */}
                      <td className="p-2.5 text-slate-700 font-semibold">{s.className}</td>

                      {/* Unjustified Hours with +/- */}
                      <td className="p-2.5 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustHours(s, 'unjustified', -1)}
                            className="no-print p-0.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer text-slate-600"
                            title={isFr ? 'Diminuer une heure' : 'إنقاص ساعة'}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold tabular-nums text-red-700 w-6 text-center text-sm">
                            {s.unjustifiedHours}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustHours(s, 'unjustified', 1)}
                            className="no-print p-0.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer text-slate-600"
                            title={isFr ? 'Ajouter une heure' : 'إضافة ساعة'}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Justified Hours with +/- */}
                      <td className="p-2.5 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustHours(s, 'justified', -1)}
                            className="no-print p-0.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer text-slate-600"
                            title={isFr ? 'Diminuer une heure' : 'إنقاص ساعة'}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="font-bold tabular-nums text-blue-800 w-6 text-center text-sm">
                            {s.justifiedHours}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustHours(s, 'justified', 1)}
                            className="no-print p-0.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer text-slate-600"
                            title={isFr ? 'Ajouter une heure' : 'إضافة ساعة'}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Total Absence Hours */}
                      <td className="p-2.5 text-center font-black tabular-nums text-slate-800">
                        {totalHours}
                      </td>

                      {/* Delays Count with +/- */}
                      <td className="p-2.5 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustDelays(s, -1)}
                            className="no-print p-0.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer text-slate-600"
                            title={isFr ? 'Diminuer un retard' : 'إنقاص تأخر'}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span
                            className={`font-black tabular-nums w-6 text-center text-sm ${
                              delays > 0 ? 'text-amber-700' : 'text-slate-400'
                            }`}
                          >
                            {delays}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustDelays(s, 1)}
                            className="no-print p-0.5 rounded border border-slate-300 hover:bg-slate-100 cursor-pointer text-slate-600"
                            title={isFr ? 'Ajouter un retard' : 'إضافة تأخر'}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </td>

                      {/* Absence Percentage % */}
                      <td className="p-2.5 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs font-bold tabular-nums ${
                            Number(pct) >= 10
                              ? 'bg-red-100 text-red-800 border border-red-300'
                              : Number(pct) >= 5
                              ? 'bg-amber-100 text-amber-800 border border-amber-300'
                              : Number(pct) > 0
                              ? 'bg-blue-50 text-blue-800 border border-blue-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {pct}%
                        </span>
                      </td>

                      {/* Administrative Measure */}
                      <td className="p-2.5">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-xs border ${measure.color}`}
                        >
                          {measure.label}
                        </span>
                      </td>

                      {/* Interconnected Quick Actions */}
                      <td className="p-2.5 text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          {onQuickEntryPermission && (
                            <button
                              type="button"
                              onClick={() => onQuickEntryPermission(s)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-300 rounded hover:bg-amber-100 cursor-pointer transition"
                              title={isFr ? 'Billet d’entrée' : 'ورقة سماح بالدخول'}
                            >
                              <Clock className="w-3 h-3 text-amber-700" />
                              <span>{isFr ? 'Billet' : 'دخول'}</span>
                            </button>
                          )}

                          {onOpenBehaviorRegister && (
                            <button
                              type="button"
                              onClick={() => onOpenBehaviorRegister(s)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-rose-50 text-rose-800 border border-rose-300 rounded hover:bg-rose-100 cursor-pointer transition"
                              title={isFr ? 'Enregistrer un incident disciplinaire' : 'تسجيل مخالفة / سلوك'}
                            >
                              <FileText className="w-3 h-3 text-rose-700" />
                              <span>{isFr ? 'Discipline' : 'سلوك'}</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ModuleModal>
  );
};
