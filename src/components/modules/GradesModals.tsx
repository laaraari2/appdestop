import React, { useMemo, useState } from 'react';
import { Calculator, FileSpreadsheet, Printer } from 'lucide-react';
import type { SchoolInfo, Student } from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

/* 7. حساب النقطة N4 */
export const N4CalculatorModule: React.FC<{
  students: Student[];
  onBulkUpdate: (updated: Student[]) => void;
  onClose: () => void;
}> = ({ students, onBulkUpdate, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');
  const [ccWeight, setCcWeight] = useState(50);
  const [examWeight, setExamWeight] = useState(50);

  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );

  const totalWeight = Math.max(1, ccWeight + examWeight);

  const handleRecalculateClass = () => {
    const map = new Map<string, number>();
    classStudents.forEach((s) => {
      const n4 = Number(
        (((s.ccScore * ccWeight) + (s.examScore * examWeight)) / totalWeight).toFixed(2)
      );
      map.set(s.id, Math.min(20, Math.max(0, n4)));
    });
    onBulkUpdate(
      students.map((s) => (map.has(s.id) ? { ...s, n4Score: map.get(s.id)! } : s))
    );
  };

  const handleScoreChange = (student: Student, field: 'ccScore' | 'examScore', val: number) => {
    const clamped = Math.min(20, Math.max(0, isNaN(val) ? 0 : val));
    const nextCc = field === 'ccScore' ? clamped : student.ccScore;
    const nextExam = field === 'examScore' ? clamped : student.examScore;
    const n4 = Number((((nextCc * ccWeight) + (nextExam * examWeight)) / totalWeight).toFixed(2));
    onBulkUpdate(
      students.map((s) =>
        s.id === student.id ? { ...s, [field]: clamped, n4Score: n4 } : s
      )
    );
  };

  const classAvg = useMemo(() => {
    if (classStudents.length === 0) return '0.00';
    const sum = classStudents.reduce((a, s) => a + s.n4Score, 0);
    return (sum / classStudents.length).toFixed(2);
  }, [classStudents]);

  return (
    <ModuleModal
      title={isFr ? 'Calcul de la Note N4' : 'حساب النقطة N4'}
      subtitle={
        isFr
          ? "Calcul de la note N4 à partir du contrôle continu et de l'examen avec pondérations"
          : 'احتساب النقطة N4 انطلاقاً من المراقبة المستمرة والامتحان مع ضبط المعاملات'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-3.5 border border-slate-300 rounded items-end">
          <label className="text-xs font-semibold">
            {isFr ? 'Classe' : 'القسم'}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
            >
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold">
            {isFr ? 'Poids Contrôle Continu (%)' : 'نسبة المراقبة المستمرة (%)'}
            <input
              type="number"
              min={0}
              max={100}
              value={ccWeight}
              onChange={(e) => setCcWeight(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
            />
          </label>
          <label className="text-xs font-semibold">
            {isFr ? 'Poids Examen (%)' : 'نسبة الامتحان (%)'}
            <input
              type="number"
              min={0}
              max={100}
              value={examWeight}
              onChange={(e) => setExamWeight(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
            />
          </label>
          <button
            type="button"
            onClick={handleRecalculateClass}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            <span>{isFr ? 'Recalculer pour la classe' : 'حساب وتحديث N4'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-300 px-4 py-2.5 rounded text-sm font-bold">
          <span>
            {isFr ? 'Moyenne de classe en N4:' : 'معدل القسم في N4:'} <span className="text-red-700 tabular-nums">{classAvg} / 20</span>
          </span>
          <span>
            {isFr ? 'Admis (≥ 10):' : 'عدد الناجحين (≥ 10):'}{' '}
            <span className="text-emerald-700 tabular-nums">
              {classStudents.filter((s) => s.n4Score >= 10).length} / {classStudents.length}
            </span>
          </span>
        </div>

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
            <thead className="bg-slate-100 border-b">
              <tr>
                <th className="p-2.5">{isFr ? 'N°' : 'ر.ت'}</th>
                <th className="p-2.5">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2.5">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                <th className="p-2.5">{isFr ? 'Contrôle Continu' : 'المراقبة المستمرة'}</th>
                <th className="p-2.5">{isFr ? 'Note Examen' : 'نقطة الامتحان'}</th>
                <th className="p-2.5">{isFr ? 'Note N4' : 'النقطة N4'}</th>
                <th className="p-2.5">{isFr ? 'Mention' : 'الملاحظة'}</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((s, idx) => (
                <tr key={s.id} className="border-b hover:bg-slate-50">
                  <td className="p-2.5 tabular-nums">{idx + 1}</td>
                  <td className="p-2.5 font-mono tabular-nums">{s.massarCode}</td>
                  <td className="p-2.5 font-bold">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={20}
                      value={s.ccScore}
                      onChange={(e) => handleScoreChange(s, 'ccScore', parseFloat(e.target.value))}
                      className="w-20 px-2 py-1 border border-slate-300 rounded tabular-nums text-center"
                    />
                  </td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={20}
                      value={s.examScore}
                      onChange={(e) => handleScoreChange(s, 'examScore', parseFloat(e.target.value))}
                      className="w-20 px-2 py-1 border border-slate-300 rounded tabular-nums text-center"
                    />
                  </td>
                  <td className="p-2.5 font-extrabold tabular-nums text-blue-900">{s.n4Score}</td>
                  <td className="p-2.5">
                    {s.n4Score >= 10 ? (
                      <span className="text-emerald-700 font-bold">{isFr ? 'Admis' : 'مقبول'}</span>
                    ) : (
                      <span className="text-red-700 font-bold">{isFr ? 'Ajourné' : 'دون المعدل'}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleModal>
  );
};

/* 8. حساب نقطة المواظبة */
export const ConductScoreModule: React.FC<{
  students: Student[];
  defaultDeductionPerHour?: number;
  defaultMinConduct?: number;
  onBulkUpdate: (updated: Student[]) => void;
  onClose: () => void;
}> = ({
  students,
  defaultDeductionPerHour = 0.5,
  defaultMinConduct = 8,
  onBulkUpdate,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');
  const [deductionPerHour, setDeductionPerHour] = useState(defaultDeductionPerHour);
  const [minConduct, setMinConduct] = useState(defaultMinConduct);

  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );

  const applyConductRule = () => {
    const map = new Map<string, number>();
    classStudents.forEach((s) => {
      const score = Math.max(
        minConduct,
        Math.min(20, Number((20 - s.unjustifiedHours * deductionPerHour).toFixed(2)))
      );
      map.set(s.id, score);
    });
    onBulkUpdate(
      students.map((s) => (map.has(s.id) ? { ...s, conductScore: map.get(s.id)! } : s))
    );
  };

  const updateManualConduct = (student: Student, value: number) => {
    const clamped = Math.min(20, Math.max(0, isNaN(value) ? 20 : value));
    onBulkUpdate(
      students.map((s) => (s.id === student.id ? { ...s, conductScore: clamped } : s))
    );
  };

  return (
    <ModuleModal
      title={t('conductScore')}
      subtitle={
        isFr
          ? "Calcul automatique de la note d'assiduité /20 basé sur les heures d'absence"
          : 'احتساب نقطة المواظبة /20 آلياً بناءً على ساعات الغياب غير المبرر'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-3.5 border border-slate-300 rounded items-end">
          <label className="text-xs font-semibold">
            {isFr ? 'Classe' : 'القسم'}
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
            >
              {classes.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="text-xs font-semibold">
            {isFr ? 'Déduction par heure non justifiée' : 'الخصم عن كل ساعة غير مبررة'}
            <input
              type="number"
              step="0.25"
              min={0}
              max={5}
              value={deductionPerHour}
              onChange={(e) => setDeductionPerHour(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
            />
          </label>
          <label className="text-xs font-semibold">
            {isFr ? "Note minimale d'assiduité" : 'الحد الأدنى لنقطة المواظبة'}
            <input
              type="number"
              min={0}
              max={20}
              value={minConduct}
              onChange={(e) => setMinConduct(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
            />
          </label>
          <button
            type="button"
            onClick={applyConductRule}
            className="px-4 py-2 text-sm font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer"
          >
            {isFr ? 'Appliquer la règle à la classe' : 'تطبيق القاعدة على القسم'}
          </button>
        </div>

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
            <thead className="bg-slate-100 border-b">
              <tr>
                <th className="p-2.5">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2.5">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                <th className="p-2.5">{isFr ? 'Absence non justifiée (h)' : 'الغياب غير المبرر (س)'}</th>
                <th className="p-2.5">{isFr ? 'Absence justifiée (h)' : 'الغياب المبرر (س)'}</th>
                <th className="p-2.5">{isFr ? "Note d'assiduité / 20" : 'نقطة المواظبة / 20'}</th>
                <th className="p-2.5">{isFr ? 'Appréciation' : 'التقدير'}</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((s) => (
                <tr key={s.id} className="border-b hover:bg-slate-50">
                  <td className="p-2.5 font-mono tabular-nums">{s.massarCode}</td>
                  <td className="p-2.5 font-bold">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="p-2.5 tabular-nums text-red-700 font-bold">{s.unjustifiedHours}</td>
                  <td className="p-2.5 tabular-nums text-blue-700">{s.justifiedHours}</td>
                  <td className="p-2.5">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={20}
                      value={s.conductScore}
                      onChange={(e) => updateManualConduct(s, parseFloat(e.target.value))}
                      className="w-20 px-2 py-1 border border-slate-300 rounded font-bold tabular-nums text-center"
                    />
                  </td>
                  <td className="p-2.5">
                    {s.conductScore >= 18
                      ? isFr ? 'Très assidu' : 'مواظب ممتاز'
                      : s.conductScore >= 14
                      ? isFr ? 'Bon' : 'حسن'
                      : isFr ? 'À surveiller' : 'يستوجب التتبع'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleModal>
  );
};

/* 14 & 15. ورقة تنقيط الفروض / ورقة تنقيط الامتحان */
export const GradingSheetModule: React.FC<{
  mode: 'homework' | 'exam';
  students: Student[];
  schoolInfo: SchoolInfo;
  onBulkUpdate: (updated: Student[]) => void;
  onClose: () => void;
}> = ({ mode, students, schoolInfo, onBulkUpdate, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');
  const [subject, setSubject] = useState(isFr ? 'Mathématiques' : 'الرياضيات');
  const [period, setPeriod] = useState(
    mode === 'homework'
      ? isFr ? 'Contrôle continu N°1' : 'الفرض المحروس رقم 1'
      : isFr ? 'Examen unifié' : 'الامتحان الموحد'
  );
  const [teacher, setTeacher] = useState(isFr ? 'M./Mme le Professeur' : 'ذ. الأستاذ المشرف');

  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );

  const scoreField = mode === 'homework' ? 'ccScore' : 'examScore';

  const handleScoreEdit = (student: Student, value: number) => {
    const clamped = Math.min(20, Math.max(0, isNaN(value) ? 0 : value));
    onBulkUpdate(
      students.map((s) => (s.id === student.id ? { ...s, [scoreField]: clamped } : s))
    );
  };

  return (
    <ModuleModal
      title={
        mode === 'homework'
          ? isFr
            ? 'Fiche de notation des devoirs'
            : 'ورقة تنقيط الفروض'
          : t('examGrading')
      }
      subtitle={
        isFr
          ? "Remplissage et impression des fiches de notation officielles et export vers Excel"
          : 'تعبئة وطباعة أوراق التنقيط الرسمية وتصديرها إلى Excel'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print grid grid-cols-1 sm:grid-cols-5 gap-2.5 bg-white p-3.5 border border-slate-300 rounded">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
          >
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={isFr ? 'Matière' : 'المادة الدراسية'}
            className="px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <input
            type="text"
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            placeholder={isFr ? 'Devoir / Examen' : 'الفرض / الامتحان'}
            className="px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <input
            type="text"
            value={teacher}
            onChange={(e) => setTeacher(e.target.value)}
            placeholder={isFr ? "Nom de l'enseignant(e)" : "اسم الأستاذ(ة)"}
            className="px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <button
            type="button"
            onClick={() =>
              exportRowsToExcel(
                classStudents.map((s, i) => ({
                  [isFr ? 'N°' : 'ر.ت']: i + 1,
                  [isFr ? 'Code Massar' : 'رقم مسار']: s.massarCode,
                  [isFr ? 'Nom et Prénom' : 'النسب والاسم']: `${s.lastName} ${s.firstName}`,
                  [isFr ? 'Note / 20' : 'النقطة / 20']: s[scoreField],
                })),
                isFr ? 'Fiche_Notation' : 'ورقة_التنقيط',
                `${mode === 'homework' ? (isFr ? 'Notation_Devoirs' : 'تنقيط_الفروض') : (isFr ? 'Notation_Examens' : 'تنقيط_الامتحان')}_${selectedClass}.xlsx`
              )
            }
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
          </button>
        </div>

        <div className="bg-white border-2 border-slate-800 rounded p-4 space-y-3">
          <div className="flex flex-wrap justify-between text-xs font-bold border-b-2 border-slate-700 pb-2">
            <div>
              {schoolInfo.institution} · {schoolInfo.directorate}
            </div>
            <div>
              {isFr ? 'Matière:' : 'المادة:'} {subject} · {isFr ? 'Classe:' : 'القسم:'} {selectedClass} · {period}
            </div>
            <div>{isFr ? 'Enseignant(e):' : 'الأستاذ(ة):'} {teacher}</div>
          </div>

          <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'} border-collapse`}>
            <thead>
              <tr className="bg-slate-100 border border-slate-400">
                <th className="p-2 border border-slate-400 w-12">{isFr ? 'N°' : 'ر.ت'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Nom et Prénom' : 'النسب والاسم'}</th>
                <th className="p-2 border border-slate-400 w-32">{isFr ? 'Note / 20' : 'النقطة / 20'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Appréciation' : 'ملاحظات'}</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((s, idx) => (
                <tr key={s.id} className="border border-slate-300">
                  <td className="p-2 border border-slate-300 tabular-nums">{idx + 1}</td>
                  <td className="p-2 border border-slate-300 font-mono tabular-nums">{s.massarCode}</td>
                  <td className="p-2 border border-slate-300 font-bold">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="p-2 border border-slate-300 text-center">
                    <input
                      type="number"
                      step="0.25"
                      min={0}
                      max={20}
                      value={s[scoreField]}
                      onChange={(e) => handleScoreEdit(s, parseFloat(e.target.value))}
                      className="w-20 px-2 py-0.5 border border-slate-300 rounded text-center font-bold tabular-nums"
                    />
                  </td>
                  <td className="p-2 border border-slate-300 text-slate-600">
                    {s[scoreField] >= 16
                      ? isFr ? 'Très Bien' : 'حسن جداً'
                      : s[scoreField] >= 12
                      ? isFr ? 'Bien' : 'مستحسن'
                      : s[scoreField] >= 10
                      ? isFr ? 'Moyen' : 'متوسط'
                      : isFr ? 'Besoin de soutien' : 'يحتاج دعماً'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleModal>
  );
};

/* 16. طباعة ورقة التنقيط N4 */
export const PrintN4SheetModule: React.FC<{
  students: Student[];
  schoolInfo: SchoolInfo;
  onClose: () => void;
}> = ({ students, schoolInfo, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');

  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );

  return (
    <ModuleModal
      title={t('printN4Sheet')}
      subtitle={
        isFr
          ? 'Relevé de notes final N4 prêt pour impression ou export'
          : 'كشف النقط النهائي N4 جاهز للطباعة أو التصدير'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-3 border border-slate-300 rounded">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
          >
            {classes.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  classStudents.map((s, i) => ({
                    [isFr ? 'N°' : 'ر.ت']: i + 1,
                    [isFr ? 'Code Massar' : 'رقم مسار']: s.massarCode,
                    [isFr ? 'Nom complet' : 'الاسم الكامل']: `${s.lastName} ${s.firstName}`,
                    [isFr ? 'Contrôle' : 'المراقبة']: s.ccScore,
                    [isFr ? 'Examen' : 'الامتحان']: s.examScore,
                    [isFr ? 'Assiduité' : 'المواظبة']: s.conductScore,
                    'N4': s.n4Score,
                  })),
                  isFr ? 'Releve_N4' : 'كشف_N4',
                  `${isFr ? 'Fiche_Notation_N4' : 'ورقة_التنقيط_N4'}_${selectedClass}.xlsx`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 text-white rounded cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                printDocument({
                  title: isFr ? `Fiche_Notation_N4_${selectedClass}` : `ورقة_التنقيط_N4_${selectedClass}`,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-amber-400 text-slate-950 border border-slate-900 rounded cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Imprimer la feuille' : 'طباعة الورقة'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white border-2 border-slate-800 rounded p-5 space-y-4">
          <div className="flex justify-between text-xs font-bold border-b-2 border-slate-800 pb-3">
            <div>
              <div>{schoolInfo.academy}</div>
              <div>{schoolInfo.directorate}</div>
              <div>{schoolInfo.institution}</div>
            </div>
            <div className="text-center">
              <div className="text-base font-extrabold">{isFr ? 'Fiche de Notation N4' : 'ورقة التنقيط N4'}</div>
              <div>{isFr ? 'Classe:' : 'القسم:'} {selectedClass}</div>
            </div>
            <div className={isFr ? 'text-right' : 'text-left'}>
              <div>{isFr ? 'Année scolaire:' : 'الموسم الدراسي:'} {schoolInfo.academicYear}</div>
              <div>{isFr ? "Nombre d'élèves:" : 'عدد التلاميذ:'} {classStudents.length}</div>
            </div>
          </div>

          <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'} border-collapse`}>
            <thead>
              <tr className="bg-slate-100">
                <th className="p-2 border border-slate-400">{isFr ? 'N°' : 'ر.ت'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Contrôle' : 'المراقبة'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Examen' : 'الامتحان'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Assiduité' : 'المواظبة'}</th>
                <th className="p-2 border border-slate-400">{isFr ? 'Note N4' : 'النقطة N4'}</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((s, idx) => (
                <tr key={s.id}>
                  <td className="p-2 border border-slate-300 tabular-nums">{idx + 1}</td>
                  <td className="p-2 border border-slate-300 font-mono tabular-nums">{s.massarCode}</td>
                  <td className="p-2 border border-slate-300 font-bold">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="p-2 border border-slate-300 tabular-nums">{s.ccScore}</td>
                  <td className="p-2 border border-slate-300 tabular-nums">{s.examScore}</td>
                  <td className="p-2 border border-slate-300 tabular-nums">{s.conductScore}</td>
                  <td className="p-2 border border-slate-300 font-extrabold tabular-nums text-blue-900">
                    {s.n4Score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </ModuleModal>
  );
};

