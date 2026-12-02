import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
  AlertCircle,
  HelpCircle,
  Check,
  Info,
} from 'lucide-react';
import type {
  ContinuousAssessmentSubject,
  DiagnosticSubjectResult,
  SchoolInfo,
  StaffMember,
  Student,
  StudentPedagogicalTracking,
  SupportSessionRecord,
} from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';
import { FEATURES } from '../../config/buildConfig';

const DEFAULT_SUBJECTS = [
  'اللغة العربية',
  'الفرنسية',
  'الرياضيات',
  'العلوم الفيزيائية',
  'علوم الحياة والأرض',
  'التربية الإسلامية',
  'الاجتماعيات',
  'اللغة الإنجليزية',
  'الإعلاميات',
];

const getStudentFullName = (s?: Student | null): string => {
  if (!s) return '';
  return `${s.lastName || ''} ${s.firstName || ''}`.trim() || s.massarCode || s.id;
};

const DEFAULT_DEMO_STUDENT: Student = {
  id: 'STU-DEMO-01',
  firstName: 'ياسين',
  lastName: 'الفاسي (تلميذ تجريبي)',
  className: '3AC-1',
  level: 'الثالثة إعدادي',
  massarCode: 'G134829105',
  birthDate: '2011-05-15',
  gender: 'ذكر',
  status: 'متمدرس',
  repeater: false,
  fileNumber: '1',
  shelfCode: 'A-01',
  missingDocs: [],
  guardianName: 'ولي الأمر',
  guardianPhone: '0661234567',
  justifiedHours: 0,
  unjustifiedHours: 0,
  ccScore: 14,
  examScore: 14,
  n4Score: 14,
  conductScore: 20,
};

interface PedagogicalTrackingModalProps {
  trackings: StudentPedagogicalTracking[];
  students: Student[];
  staffMembers: StaffMember[];
  schoolInfo: SchoolInfo;
  onSaveTracking: (tracking: StudentPedagogicalTracking) => void;
  onDeleteTracking?: (id: string) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

export const PedagogicalTrackingModule: React.FC<PedagogicalTrackingModalProps> = ({
  trackings = [],
  students = [],
  staffMembers = [],
  schoolInfo,
  onSaveTracking,
  onDeleteTracking,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const safeTrackings: StudentPedagogicalTracking[] = Array.isArray(trackings) ? trackings : [];
  const safeStudents: Student[] = Array.isArray(students) ? students : [];
  const safeStaff: StaffMember[] = Array.isArray(staffMembers) ? staffMembers : [];

  // Fallback to demo student if students list is empty
  const isUsingDemoStudent = safeStudents.length === 0;
  const effectiveStudents = useMemo(() => {
    return safeStudents.length > 0 ? safeStudents : [DEFAULT_DEMO_STUDENT];
  }, [safeStudents]);

  // Filters & Selection
  const classes = useMemo(
    () => ['الكل', ...Array.from(new Set(effectiveStudents.map((s) => s.className || '').filter(Boolean)))],
    [effectiveStudents]
  );
  const [selectedClass, setSelectedClass] = useState<string>('الكل');
  const [studentSearch, setStudentSearch] = useState('');
  const [activeTab, setActiveTab] = useState<'diagnostic' | 'continuous'>('diagnostic');
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    effectiveStudents[0]?.id ?? DEFAULT_DEMO_STUDENT.id
  );

  // Filtered students
  const filteredStudents = useMemo(() => {
    const q = (studentSearch || '').trim().toLowerCase();
    return effectiveStudents.filter((s) => {
      const matchClass = selectedClass === 'الكل' || s.className === selectedClass;
      const fullName = getStudentFullName(s).toLowerCase();
      const massar = (s.massarCode || '').toLowerCase();
      const matchQuery = !q || fullName.includes(q) || massar.includes(q);
      return matchClass && matchQuery;
    });
  }, [effectiveStudents, selectedClass, studentSearch]);

  const activeStudent: Student = useMemo(() => {
    return (
      effectiveStudents.find((s) => s.id === selectedStudentId) ??
      filteredStudents[0] ??
      effectiveStudents[0] ??
      DEFAULT_DEMO_STUDENT
    );
  }, [effectiveStudents, selectedStudentId, filteredStudents]);

  // Current tracking generator function
  const buildInitialTracking = (st: Student): StudentPedagogicalTracking => {
    const targetStudentId = st?.id ?? DEFAULT_DEMO_STUDENT.id;
    const existing = safeTrackings.find((t) => t && t.studentId === targetStudentId);
    if (existing) {
      return {
        id: existing.id || `TRK-${targetStudentId}`,
        studentId: targetStudentId,
        studentName: existing.studentName || getStudentFullName(st) || getStudentFullName(DEFAULT_DEMO_STUDENT),
        studentMassar: existing.studentMassar || st.massarCode || DEFAULT_DEMO_STUDENT.massarCode,
        className: existing.className || st.className || DEFAULT_DEMO_STUDENT.className,
        academicYear: existing.academicYear || schoolInfo?.academicYear || '2026/2027',
        diagnosticResults:
          Array.isArray(existing.diagnosticResults) && existing.diagnosticResults.length > 0
            ? existing.diagnosticResults.map((d) => ({
                subject: d.subject || 'مادة',
                masteryLevel: d.masteryLevel || 'في طور التحكم',
                score: d.score !== undefined && d.score !== null ? String(d.score) : '',
                difficulties: d.difficulties || '',
                remedialPlan: d.remedialPlan || '',
              }))
            : DEFAULT_SUBJECTS.map((subj) => ({
                subject: subj,
                masteryLevel: 'في طور التحكم' as const,
                score: '',
                difficulties: '',
                remedialPlan: '',
              })),
        continuousAssessments:
          Array.isArray(existing.continuousAssessments) && existing.continuousAssessments.length > 0
            ? existing.continuousAssessments.map((ca) => ({
                subject: ca.subject || 'مادة',
                exam1: ca.exam1 ?? null,
                exam2: ca.exam2 ?? null,
                exam3: ca.exam3 ?? null,
                exam4: ca.exam4 ?? null,
                status: ca.status || 'في طور التمكن',
                supportSessionsCount: Number(ca.supportSessionsCount) || 0,
                supportSessionsNotes: ca.supportSessionsNotes || '',
              }))
            : DEFAULT_SUBJECTS.map((subj) => ({
                subject: subj,
                exam1: null,
                exam2: null,
                exam3: null,
                exam4: null,
                status: 'في طور التمكن' as const,
                supportSessionsCount: 0,
                supportSessionsNotes: '',
              })),
        supportSessions: Array.isArray(existing.supportSessions) ? existing.supportSessions : [],
        generalObservations: existing.generalObservations || '',
        updatedAt: existing.updatedAt || new Date().toISOString().slice(0, 10),
      };
    }

    return {
      id: `TRK-${st.id}`,
      studentId: st.id,
      studentName: getStudentFullName(st),
      studentMassar: st.massarCode,
      className: st.className,
      academicYear: schoolInfo?.academicYear || '2026/2027',
      diagnosticResults: DEFAULT_SUBJECTS.map((subj, idx) => ({
        subject: subj,
        masteryLevel: idx === 0 || idx === 3 ? 'متحكم' : idx === 2 ? 'غير متحكم' : 'في طور التحكم',
        score: idx === 0 ? '16' : idx === 2 ? '8.5' : idx === 3 ? '14' : '11',
        difficulties: idx === 2 ? 'صعوبة في الحساب الجبري والجذور المربعة' : '',
        remedialPlan: idx === 2 ? 'إدراج التلميذ في فوج الدعم المؤسساتي' : '',
      })),
      continuousAssessments: DEFAULT_SUBJECTS.map((subj, idx) => ({
        subject: subj,
        exam1: idx === 0 ? 16 : idx === 2 ? 9.5 : 12,
        exam2: idx === 0 ? 17 : idx === 2 ? 11 : 12.5,
        exam3: idx === 0 ? 16.5 : idx === 2 ? 13 : null,
        exam4: idx === 0 ? 17.5 : idx === 2 ? 14 : null,
        status: idx === 0 || idx === 3 ? 'متمكن' : idx === 2 ? 'غير متمكن' : 'في طور التمكن',
        supportSessionsCount: idx === 2 ? 3 : idx === 1 ? 1 : 0,
        supportSessionsNotes: idx === 2 ? 'تحسن ملحوظ بعد 3 حصص دعم في الرياضيات' : '',
      })),
      supportSessions: [
        {
          id: 'SES-01',
          subject: 'الرياضيات',
          date: '2026-10-18',
          sessionCount: 2,
          teacherName: safeStaff[0]?.fullName || 'ذ. أستاذ الرياضيات',
          supportType: 'دعم مؤسساتي',
          outcome: 'تحسن ملحوظ',
          notes: 'مراجعة المتطابقات الهامة وتبسيط الجذور المربعة',
        },
      ],
      generalObservations: 'تلميذ مواظب ومتفاعل، استفاد بشكل إيجابي من حصص الدعم في الرياضيات.',
      updatedAt: new Date().toISOString().slice(0, 10),
    };
  };

  // Live editable state
  const [draft, setDraft] = useState<StudentPedagogicalTracking>(() =>
    buildInitialTracking(activeStudent)
  );

  // Sync draft when activeStudent changes
  React.useEffect(() => {
    if (activeStudent) {
      setDraft(buildInitialTracking(activeStudent));
    }
  }, [activeStudent.id, trackings]);

  // Printable Area Ref
  const printAreaRef = useRef<HTMLDivElement>(null);

  // New Subject Modal
  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');

  // Support Session quick modal
  const [showAddSessionModal, setShowAddSessionModal] = useState(false);
  const [sessionSubject, setSessionSubject] = useState(DEFAULT_SUBJECTS[0]);
  const [sessionDate, setSessionDate] = useState(new Date().toISOString().slice(0, 10));
  const [sessionCount, setSessionCount] = useState<number>(1);
  const [sessionTeacher, setSessionTeacher] = useState(staffMembers[0]?.fullName ?? '');
  const [sessionType, setSessionType] = useState<SupportSessionRecord['supportType']>('دعم مؤسساتي');
  const [sessionOutcome, setSessionOutcome] = useState<SupportSessionRecord['outcome']>('في طور التحسن');
  const [sessionNotes, setSessionNotes] = useState('');

  // Auto-save helper
  const handleSaveDraft = (updated: StudentPedagogicalTracking) => {
    setDraft(updated);
    onSaveTracking(updated);
    onNotify?.(isFr ? 'Données sauvegardées' : 'تم حفظ البيانات بنجاح', 'success');
  };

  // Diagnostic Stats
  const diagnosticStats = useMemo(() => {
    const list = draft.diagnosticResults || [];
    return {
      mastered: list.filter((r) => r.masteryLevel === 'متحكم').length,
      inProgress: list.filter((r) => r.masteryLevel === 'في طور التحكم').length,
      notMastered: list.filter((r) => r.masteryLevel === 'غير متحكم').length,
      total: list.length,
    };
  }, [draft.diagnosticResults]);

  // Continuous Assessment Stats
  const assessmentStats = useMemo(() => {
    const list = draft.continuousAssessments || [];
    const totalSessions = (draft.supportSessions || []).reduce(
      (acc, s) => acc + (Number(s.sessionCount) || 0),
      0
    );
    return {
      mastered: list.filter((r) => r.status === 'متمكن').length,
      notMastered: list.filter((r) => r.status === 'غير متمكن').length,
      inProgress: list.filter((r) => r.status === 'في طور التمكن').length,
      totalSessions,
    };
  }, [draft.continuousAssessments, draft.supportSessions]);

  // Teachers list
  const teacherOptions = useMemo(() => {
    const list = staffMembers.filter((m) => m.category === 'أستاذ' || m.category === 'إداري');
    return list.length > 0 ? list.map((m) => m.fullName) : ['ذ. أستاذ المادة', 'ذة. أستاذة المادة'];
  }, [staffMembers]);

  // Export to Excel
  const handleExportExcel = () => {
    const diagList = Array.isArray(draft.diagnosticResults) ? draft.diagnosticResults : [];
    const contList = Array.isArray(draft.continuousAssessments) ? draft.continuousAssessments : [];
    const rows = contList.map((ca, idx) => {
      const diag = diagList[idx];
      return {
        'رقم مسار': draft.studentMassar || '',
        'اسم التلميذ': draft.studentName || '',
        'القسم': draft.className || '',
        'المادة': ca.subject || '',
        'التقويم التشخيصي (التحكم)': diag?.masteryLevel || '—',
        'نقطة التشخيص': diag?.score || '—',
        'الفرض الأول': ca.exam1 ?? '—',
        'الفرض الثاني': ca.exam2 ?? '—',
        'الفرض الثالث': ca.exam3 ?? '—',
        'الفرض الرابع': ca.exam4 ?? '—',
        'وضعية التمكن': ca.status || 'في طور التمكن',
        'حصص الدعم المستفاد منها': ca.supportSessionsCount || 0,
        'ملاحظات الدعم': ca.supportSessionsNotes || '',
      };
    });
    exportRowsToExcel(
      rows,
      'التتبع_التربوي',
      `التتبع_التربوي_${draft.studentName || 'تلميذ'}_${draft.className || 'قسم'}.xlsx`
    );
    onNotify?.(isFr ? 'Fiche exportée avec succès' : 'تم تصدير ملف Excel بنجاح', 'success');
  };

  // Print current student tracking sheet
  const handlePrintSheet = () => {
    const stName = getStudentFullName(activeStudent);
    printDocument({
      element: printAreaRef.current,
      title: isFr
        ? `Fiche_Suivi_Pedagogique_${stName}`
        : `بطاقة_التتبع_التربوي_${stName}`,
    });
  };

  return (
    <ModuleModal
      title={isFr ? "Suivi pédagogique de l'élève" : 'التتبع التربوي للتلميذ'}
      subtitle={
        isFr
          ? 'Évaluation diagnostique, devoirs du contrôle continu et séances de soutien scolaire'
          : 'نتائج التقويم التشخيصي، فروض المراقبة المستمرة، وحصص الدعم التربوي'
      }
      onClose={onClose}
      maxWidthClass="max-w-7xl"
    >
      <div className="flex flex-col h-full space-y-3.5">
        {/* Notice banner if empty database */}
        {isUsingDemoStudent && (
          <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-md text-xs text-amber-950 flex items-center gap-2">
            <Info className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {isFr
                ? "Notice : Aucune liste d'élèves n'est encore chargée dans l'application. Un modèle interactif complet est affiché ci-dessous pour tester et saisir les données."
                : 'تنبيه : لم يتم استيراد لائحة التلاميذ بعد. يتم حالياً عرض نموذج تجريبي تفاعلي كامل لبطاقة التتبع التربوي لتجربته وملء النقط وحصص الدعم.'}
            </span>
          </div>
        )}

        {/* Top Control Bar: Class, Student search, Tab buttons, Export & Print */}
        <div className="bg-slate-100 border border-slate-300 rounded-lg p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Class Filter */}
            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 rounded border border-slate-300">
              <span className="text-xs font-bold text-slate-600">{isFr ? 'Classe:' : 'القسم:'}</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Student Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute right-2.5 top-2 text-slate-400" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder={isFr ? 'Rechercher un élève...' : 'ابحث عن تلميذ بالاسم أو مسار...'}
                className="pr-8 pl-3 py-1 text-xs border border-slate-300 rounded bg-white w-48 sm:w-60 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            {/* Student Select */}
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="text-xs font-bold px-2 py-1 bg-white border border-slate-300 rounded max-w-[220px] truncate"
            >
              {filteredStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {getStudentFullName(s)} ({s.className})
                </option>
              ))}
            </select>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {FEATURES.trackingExport && (
              <button
                type="button"
                onClick={handleExportExcel}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shadow-sm"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isFr ? 'Excel' : 'تصدير Excel'}</span>
              </button>
            )}
            {FEATURES.trackingPrint && (
              <button
                type="button"
                onClick={handlePrintSheet}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded cursor-pointer shadow-sm"
              >
                <Printer className="w-3.5 h-3.5 text-amber-300" />
                <span>{isFr ? 'Imprimer la fiche' : 'طباعة بطاقة التتبع'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Student Banner Info & Tabs Switcher */}
        <div className="bg-white border border-slate-300 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-900 border border-blue-300 font-extrabold flex items-center justify-center text-sm shadow-inner shrink-0">
              {getStudentFullName(activeStudent).slice(0, 2) || 'ت'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">
                  {getStudentFullName(activeStudent)}
                </h3>
                <span className="px-2 py-0.5 text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200 rounded-full">
                  {activeStudent.className}
                </span>
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-3 mt-0.5">
                <span>
                  {isFr ? 'Code Massar:' : 'رقم مسار:'}{' '}
                  <strong className="font-mono text-slate-800">{activeStudent.massarCode}</strong>
                </span>
                <span>•</span>
                <span>
                  {isFr ? 'N° Dossier:' : 'رقم الملف:'}{' '}
                  <strong className="font-mono text-slate-800">{activeStudent.fileNumber || activeStudent.id}</strong>
                </span>
                {activeStudent.guardianPhone && (
                  <>
                    <span>•</span>
                    <span>
                      {isFr ? 'Tél:' : 'الهاتف:'}{' '}
                      <strong className="font-mono text-slate-800">{activeStudent.guardianPhone}</strong>
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tabs Switcher */}
          <div className="flex items-center bg-slate-100 p-1 rounded-md border border-slate-300">
            <button
              type="button"
              onClick={() => setActiveTab('diagnostic')}
              className={`px-3 py-1.5 text-xs font-extrabold rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'diagnostic'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{isFr ? '1. Évaluation diagnostique' : '1. نتائج التقويم التشخيصي'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('continuous')}
              className={`px-3 py-1.5 text-xs font-extrabold rounded transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'continuous'
                  ? 'bg-blue-700 text-white shadow-sm'
                  : 'text-slate-700 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>{isFr ? '2. Contrôle continu & Soutien' : '2. فروض المراقبة المستمرة وحصص الدعم'}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: نتائج التقويم التشخيصي */}
        {activeTab === 'diagnostic' && (
          <div className="space-y-3">
            {/* Quick Stats Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-lg">
                <div className="text-[11px] font-bold text-slate-600">
                  {isFr ? 'Matières évaluées' : 'إجمالي المواد المقومة'}
                </div>
                <div className="text-lg font-extrabold text-slate-900 font-mono">
                  {diagnosticStats.total}
                </div>
              </div>
              <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg">
                <div className="text-[11px] font-bold text-emerald-800">
                  {isFr ? 'Maîtrisées' : '🟢 متحكم فيها'}
                </div>
                <div className="text-lg font-extrabold text-emerald-700 font-mono">
                  {diagnosticStats.mastered}
                </div>
              </div>
              <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg">
                <div className="text-[11px] font-bold text-amber-800">
                  {isFr ? 'En cours de maîtrise' : '🟡 في طور التحكم'}
                </div>
                <div className="text-lg font-extrabold text-amber-700 font-mono">
                  {diagnosticStats.inProgress}
                </div>
              </div>
              <div className="p-2.5 bg-red-50 border border-red-300 rounded-lg">
                <div className="text-[11px] font-bold text-red-800">
                  {isFr ? 'Non maîtrisées (besoin soutien)' : '🔴 غير متحكم فيها (تعثر)'}
                </div>
                <div className="text-lg font-extrabold text-red-700 font-mono">
                  {diagnosticStats.notMastered}
                </div>
              </div>
            </div>

            {/* Diagnostic Table */}
            <div className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-sm">
              <div className="flex items-center justify-between p-2.5 bg-slate-100 border-b border-slate-300">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-700" />
                  <span>
                    {isFr
                      ? 'Grille des résultats du test diagnostique'
                      : 'شبكة تفريغ نتائج روائز التقويم التشخيصي والتعثرات المرصودة'}
                  </span>
                </div>
                {FEATURES.trackingEdit && (
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectModal(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white hover:bg-slate-50 text-blue-800 border border-slate-300 rounded cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Ajouter une matière' : 'إضافة مادة للتقويم'}</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto max-h-[50vh]">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-300 text-slate-700 font-bold sticky top-0">
                    <tr>
                      <th className="p-2.5 w-1/5">{isFr ? 'Matière' : 'المادة المدرسة'}</th>
                      <th className="p-2.5 w-24 text-center">{isFr ? 'Note /20' : 'النقطة /20'}</th>
                      <th className="p-2.5 w-36 text-center">{isFr ? 'Degré de maîtrise' : 'درجة التحكم'}</th>
                      <th className="p-2.5 w-1/4">{isFr ? 'Difficultés constatées' : 'التعثرات والصعوبات المرصودة'}</th>
                      <th className="p-2.5 w-1/4">{isFr ? 'Plan de remédiation' : 'خطة الدعم الاستباقي'}</th>
                      <th className="p-2.5 w-10 text-center">#</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(draft.diagnosticResults || []).map((item, index) => (
                      <tr key={index} className="hover:bg-blue-50/40">
                        <td className="p-2.5 font-bold text-slate-900">{item.subject}</td>
                        <td className="p-2.5 text-center font-mono">
                          <input
                            type="text"
                            value={item.score ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.diagnosticResults];
                              updated[index].score = e.target.value;
                              handleSaveDraft({ ...draft, diagnosticResults: updated });
                            }}
                            placeholder="—"
                            className={`w-16 px-1.5 py-1 text-center font-bold text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none focus:border-blue-500' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>
                        <td className="p-2.5 text-center">
                          <select
                            value={item.masteryLevel}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.diagnosticResults];
                              updated[index].masteryLevel = e.target.value as any;
                              handleSaveDraft({ ...draft, diagnosticResults: updated });
                            }}
                            className={`w-full px-2 py-1 text-xs font-bold rounded border ${
                              !FEATURES.trackingEdit ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                            } ${
                              item.masteryLevel === 'متحكم'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : item.masteryLevel === 'في طور التحكم'
                                ? 'bg-amber-50 text-amber-800 border-amber-300'
                                : 'bg-red-50 text-red-800 border-red-300'
                            }`}
                          >
                            <option value="متحكم">🟢 متحكم</option>
                            <option value="في طور التحكم">🟡 في طور التحكم</option>
                            <option value="غير متحكم">🔴 غير متحكم</option>
                          </select>
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={item.difficulties ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.diagnosticResults];
                              updated[index].difficulties = e.target.value;
                              handleSaveDraft({ ...draft, diagnosticResults: updated });
                            }}
                            placeholder={isFr ? 'Ex: Calcul algébrique...' : 'مثال: صعوبة في الحساب، قواعد الإملاء...'}
                            className={`w-full px-2 py-1 text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={item.remedialPlan ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.diagnosticResults];
                              updated[index].remedialPlan = e.target.value;
                              handleSaveDraft({ ...draft, diagnosticResults: updated });
                            }}
                            placeholder={isFr ? 'Ex: Séances de soutien...' : 'مثال: حصص دعم، مراجعة القواعد، تمارين...'}
                            className={`w-full px-2 py-1 text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>
                        <td className="p-2.5 text-center">
                          {FEATURES.trackingDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = draft.diagnosticResults.filter((_, i) => i !== index);
                                handleSaveDraft({ ...draft, diagnosticResults: updated });
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title={isFr ? 'Supprimer' : 'حذف'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: فروض المراقبة المستمرة وحصص الدعم */}
        {activeTab === 'continuous' && (
          <div className="space-y-4">
            {/* Quick Stats Banner */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
              <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg">
                <div className="text-[11px] font-bold text-emerald-800">
                  {isFr ? 'Matières maîtrisées' : 'المواد المتمكن منها'}
                </div>
                <div className="text-lg font-extrabold text-emerald-700 font-mono">
                  {assessmentStats.mastered}
                </div>
              </div>
              <div className="p-2.5 bg-red-50 border border-red-300 rounded-lg">
                <div className="text-[11px] font-bold text-red-800">
                  {isFr ? 'Matières en difficulté' : 'المواد غير المتمكن منها'}
                </div>
                <div className="text-lg font-extrabold text-red-700 font-mono">
                  {assessmentStats.notMastered}
                </div>
              </div>
              <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg">
                <div className="text-[11px] font-bold text-amber-800">
                  {isFr ? 'En cours de maîtrise' : 'في طور التمكن'}
                </div>
                <div className="text-lg font-extrabold text-amber-700 font-mono">
                  {assessmentStats.inProgress}
                </div>
              </div>
              <div className="p-2.5 bg-blue-50 border border-blue-300 rounded-lg">
                <div className="text-[11px] font-bold text-blue-900">
                  {isFr ? 'Séances de soutien effectuées' : 'مجموع حصص الدعم'}
                </div>
                <div className="text-lg font-extrabold text-blue-800 font-mono">
                  {assessmentStats.totalSessions} {isFr ? 'séances' : 'حصة'}
                </div>
              </div>
            </div>

            {/* Continuous Assessment Main Table */}
            <div className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-sm">
              <div className="flex items-center justify-between p-2.5 bg-slate-100 border-b border-slate-300">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-blue-700" />
                  <span>
                    {isFr
                      ? 'Devoirs du contrôle continu et niveau de maîtrise'
                      : 'جدول فروض المراقبة المستمرة (الفرض 1 - 4) وتحديد التمكن وحصص الدعم'}
                  </span>
                </div>
                {FEATURES.trackingEdit && (
                  <button
                    type="button"
                    onClick={() => setShowAddSubjectModal(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-white hover:bg-slate-50 text-blue-800 border border-slate-300 rounded cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Ajouter une matière' : 'إضافة مادة'}</span>
                  </button>
                )}
              </div>

              <div className="overflow-x-auto max-h-[40vh]">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-300 text-slate-700 font-bold sticky top-0">
                    <tr>
                      <th className="p-2.5 w-1/5">{isFr ? 'Matière' : 'المادة'}</th>
                      <th className="p-2 text-center w-20">{isFr ? 'Devoir 1' : 'الفرض 1'}</th>
                      <th className="p-2 text-center w-20">{isFr ? 'Devoir 2' : 'الفرض 2'}</th>
                      <th className="p-2 text-center w-20">{isFr ? 'Devoir 3' : 'الفرض 3'}</th>
                      <th className="p-2 text-center w-20">{isFr ? 'Devoir 4' : 'الفرض 4'}</th>
                      <th className="p-2.5 text-center w-36">
                        {isFr ? 'Maîtrise' : 'التمكن من المادة'}
                      </th>
                      <th className="p-2.5 text-center w-28">
                        {isFr ? 'Séances soutien' : 'حصص الدعم'}
                      </th>
                      <th className="p-2.5">{isFr ? 'Observations & Impact' : 'ملاحظات وأثر الدعم'}</th>
                      <th className="p-2 text-center w-10">#</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {(draft.continuousAssessments || []).map((item, index) => (
                      <tr key={index} className="hover:bg-blue-50/40">
                        <td className="p-2.5 font-bold text-slate-900">{item.subject}</td>

                        {/* Exam 1 */}
                        <td className="p-1.5 text-center font-mono">
                          <input
                            type="text"
                            value={item.exam1 ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].exam1 =
                                e.target.value === '' ? null : Number(e.target.value) || e.target.value;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            placeholder="—"
                            className={`w-14 px-1 py-1 text-center font-bold text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>

                        {/* Exam 2 */}
                        <td className="p-1.5 text-center font-mono">
                          <input
                            type="text"
                            value={item.exam2 ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].exam2 =
                                e.target.value === '' ? null : Number(e.target.value) || e.target.value;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            placeholder="—"
                            className={`w-14 px-1 py-1 text-center font-bold text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>

                        {/* Exam 3 */}
                        <td className="p-1.5 text-center font-mono">
                          <input
                            type="text"
                            value={item.exam3 ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].exam3 =
                                e.target.value === '' ? null : Number(e.target.value) || e.target.value;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            placeholder="—"
                            className={`w-14 px-1 py-1 text-center font-bold text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>

                        {/* Exam 4 */}
                        <td className="p-1.5 text-center font-mono">
                          <input
                            type="text"
                            value={item.exam4 ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].exam4 =
                                e.target.value === '' ? null : Number(e.target.value) || e.target.value;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            placeholder="—"
                            className={`w-14 px-1 py-1 text-center font-bold text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>

                        {/* Status (متمكن / غير متمكن / في طور التمكن) */}
                        <td className="p-2.5 text-center">
                          <select
                            value={item.status}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].status = e.target.value as any;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            className={`w-full px-2 py-1 text-xs font-bold rounded border ${
                              !FEATURES.trackingEdit ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                            } ${
                              item.status === 'متمكن'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : item.status === 'غير متمكن'
                                ? 'bg-red-50 text-red-800 border-red-300'
                                : 'bg-amber-50 text-amber-800 border-amber-300'
                            }`}
                          >
                            <option value="متمكن">🟢 متمكن منها</option>
                            <option value="غير متمكن">🔴 غير متمكن منها</option>
                            <option value="في طور التمكن">🟡 في طور التمكن</option>
                          </select>
                        </td>

                        {/* Support Sessions Count */}
                        <td className="p-2.5 text-center font-mono">
                          <input
                            type="number"
                            min="0"
                            value={item.supportSessionsCount}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].supportSessionsCount = Number(e.target.value) || 0;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            className={`w-16 px-1.5 py-1 text-center font-bold text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>

                        {/* Notes */}
                        <td className="p-2.5">
                          <input
                            type="text"
                            value={item.supportSessionsNotes ?? ''}
                            disabled={!FEATURES.trackingEdit}
                            onChange={(e) => {
                              if (!FEATURES.trackingEdit) return;
                              const updated = [...draft.continuousAssessments];
                              updated[index].supportSessionsNotes = e.target.value;
                              handleSaveDraft({ ...draft, continuousAssessments: updated });
                            }}
                            placeholder={isFr ? 'Observations...' : 'ملاحظات حول التقدم وأثر الدعم...'}
                            className={`w-full px-2 py-1 text-xs border border-slate-300 rounded ${
                              FEATURES.trackingEdit ? 'bg-white focus:outline-none' : 'bg-slate-100 text-slate-700 cursor-not-allowed'
                            }`}
                          />
                        </td>

                        {/* Delete row */}
                        <td className="p-2 text-center">
                          {FEATURES.trackingDelete && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = draft.continuousAssessments.filter((_, i) => i !== index);
                                handleSaveDraft({ ...draft, continuousAssessments: updated });
                              }}
                              className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              title={isFr ? 'Supprimer' : 'حذف'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detailed Support Sessions Log */}
            <div className="bg-white border border-slate-300 rounded-lg p-3 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between border-b pb-2">
                <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-700" />
                  <span>
                    {isFr
                      ? 'Détail des séances de soutien scolaire réalisées'
                      : 'سجل حصص الدعم التربوي المنجزة (التاريخ، الأستاذ، نوع الدعم، والأثر)'}
                  </span>
                </div>
                {FEATURES.trackingEdit && (
                  <button
                    type="button"
                    onClick={() => setShowAddSessionModal(true)}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shadow-sm"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Enregistrer une séance' : 'تسجيل حصة دعم'}</span>
                  </button>
                )}
              </div>

              {(!draft.supportSessions || draft.supportSessions.length === 0) ? (
                <div className="py-6 text-center text-slate-400 text-xs font-semibold">
                  {isFr
                    ? 'Aucune séance de soutien enregistrée pour le moment.'
                    : 'لم يتم تسجيل أي حصة دعم لهذا التلميذ حتى الآن. انقر على «تسجيل حصة دعم» لإضافة حصة.'}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                      <tr>
                        <th className="p-2">{isFr ? 'Matière' : 'المادة'}</th>
                        <th className="p-2">{isFr ? 'Date' : 'تاريخ الحصة'}</th>
                        <th className="p-2 text-center">{isFr ? 'Nb séances' : 'عدد الحصص'}</th>
                        <th className="p-2">{isFr ? 'Enseignant(e)' : 'الأستاذ(ة) المؤطر(ة)'}</th>
                        <th className="p-2">{isFr ? 'Type de soutien' : 'طبيعة الدعم'}</th>
                        <th className="p-2">{isFr ? 'Résultat' : 'أثر الدعم'}</th>
                        <th className="p-2">{isFr ? 'Remarques' : 'ملاحظات'}</th>
                        <th className="p-2 text-center">#</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(draft.supportSessions || []).map((ses) => (
                        <tr key={ses.id} className="hover:bg-slate-50">
                          <td className="p-2 font-bold text-slate-900">{ses.subject}</td>
                          <td className="p-2 font-mono text-slate-700">{ses.date}</td>
                          <td className="p-2 text-center font-mono font-bold text-blue-800">
                            {ses.sessionCount}
                          </td>
                          <td className="p-2 text-slate-800 font-semibold">{ses.teacherName}</td>
                          <td className="p-2">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 border border-slate-300 text-slate-700">
                              {ses.supportType}
                            </span>
                          </td>
                          <td className="p-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                ses.outcome === 'تحسن ملحوظ'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : ses.outcome === 'في طور التحسن'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {ses.outcome}
                            </span>
                          </td>
                          <td className="p-2 text-slate-600 text-[11px]">{ses.notes || '—'}</td>
                          <td className="p-2 text-center">
                            {FEATURES.trackingDelete && (
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = draft.supportSessions.filter((s) => s.id !== ses.id);
                                  handleSaveDraft({ ...draft, supportSessions: updated });
                                }}
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                title={isFr ? 'Supprimer' : 'حذف'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* General Observations */}
            <div className="bg-white border border-slate-300 rounded-lg p-3 space-y-1.5 shadow-sm">
              <label className="block text-xs font-bold text-slate-800">
                {isFr
                  ? 'Observations générales de la surveillance générale & recommandations:'
                  : 'ملاحظات وتوجيهات الحراسة العامة والإدارة التربوية حول التلميذ:'}
              </label>
              <textarea
                rows={2}
                value={draft.generalObservations ?? ''}
                onChange={(e) => {
                  handleSaveDraft({ ...draft, generalObservations: e.target.value });
                }}
                placeholder={
                  isFr
                    ? 'Saisissez vos observations globales sur le parcours de cet élève...'
                    : 'سجل هنا خلاصة المتابعة والتوصيات التربوية لمجالس الأقسام أو ولي الأمر...'
                }
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded bg-white focus:outline-none"
              />
            </div>
          </div>
        )}

        {/* PRINTABLE AREA */}
        <div className="hidden">
          <div ref={printAreaRef} className="p-6 bg-white text-slate-900 space-y-4 print:block text-xs">
            <div className="border-b-2 border-slate-800 pb-3 flex items-center justify-between">
              <div className="text-center font-bold space-y-0.5 text-[11px]">
                <div>المملكة المغربية</div>
                <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                <div>أكاديمية: {schoolInfo.academy}</div>
                <div>المديرية الإقليمية: {schoolInfo.directorate}</div>
                <div>مؤسسة: {schoolInfo.institution}</div>
              </div>
              <div className="text-center">
                <div className="text-base font-extrabold text-slate-900 border-2 border-slate-900 px-4 py-1.5 rounded-md bg-slate-50 uppercase">
                  بطاقة التتبع التربوي للتلميذ
                </div>
                <div className="text-xs font-bold text-slate-600 mt-1">
                  الموسم الدراسي: {schoolInfo.academicYear}
                </div>
              </div>
              <div className="text-center font-bold text-[11px] space-y-0.5">
                <div>الحراسة العامة للخارجية</div>
                <div>مصلحة التتبع والدعم التربوي</div>
                <div>تاريخ الطباعة: {new Date().toLocaleDateString('fr-MA')}</div>
              </div>
            </div>

            <div className="border border-slate-400 rounded p-2.5 bg-slate-50 flex items-center justify-between text-xs font-bold">
              <div>
                اسم التلميذ(ة):{' '}
                <span className="font-extrabold text-blue-900 text-sm">{getStudentFullName(activeStudent)}</span>
              </div>
              <div>
                القسم: <span className="font-extrabold">{activeStudent.className}</span>
              </div>
              <div>
                رقم مسار: <span className="font-mono">{activeStudent.massarCode}</span>
              </div>
              <div>
                رقم الملف: <span className="font-mono">{activeStudent.fileNumber || activeStudent.id}</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="font-bold text-xs bg-slate-200 px-2.5 py-1 rounded border border-slate-300">
                أولاً: نتائج التقويم التشخيصي والتعثرات المرصودة (بداية الموسم)
              </div>
              <table className="w-full text-right border-collapse border border-slate-400 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-400">
                    <th className="border border-slate-300 p-1.5">المادة</th>
                    <th className="border border-slate-300 p-1.5 text-center">النقطة</th>
                    <th className="border border-slate-300 p-1.5 text-center">درجة التحكم</th>
                    <th className="border border-slate-300 p-1.5">التعثرات المرصودة</th>
                    <th className="border border-slate-300 p-1.5">خطة الدعم الاستباقي</th>
                  </tr>
                </thead>
                <tbody>
                  {(draft.diagnosticResults || []).map((d, i) => (
                    <tr key={i} className="border-b border-slate-300">
                      <td className="border border-slate-300 p-1.5 font-bold">{d.subject}</td>
                      <td className="border border-slate-300 p-1.5 text-center font-mono">{d.score || '—'}</td>
                      <td className="border border-slate-300 p-1.5 text-center font-bold">{d.masteryLevel}</td>
                      <td className="border border-slate-300 p-1.5">{d.difficulties || '—'}</td>
                      <td className="border border-slate-300 p-1.5">{d.remedialPlan || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 pt-2">
              <div className="font-bold text-xs bg-slate-200 px-2.5 py-1 rounded border border-slate-300">
                ثانياً: نتائج فروض المراقبة المستمرة وحصص الدعم التربوي
              </div>
              <table className="w-full text-right border-collapse border border-slate-400 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-400">
                    <th className="border border-slate-300 p-1.5">المادة</th>
                    <th className="border border-slate-300 p-1 text-center">الفرض 1</th>
                    <th className="border border-slate-300 p-1 text-center">الفرض 2</th>
                    <th className="border border-slate-300 p-1 text-center">الفرض 3</th>
                    <th className="border border-slate-300 p-1 text-center">الفرض 4</th>
                    <th className="border border-slate-300 p-1.5 text-center">وضعية التمكن</th>
                    <th className="border border-slate-300 p-1.5 text-center">حصص الدعم</th>
                    <th className="border border-slate-300 p-1.5">ملاحظات وأثر الدعم</th>
                  </tr>
                </thead>
                <tbody>
                  {(draft.continuousAssessments || []).map((c, i) => (
                    <tr key={i} className="border-b border-slate-300">
                      <td className="border border-slate-300 p-1.5 font-bold">{c.subject}</td>
                      <td className="border border-slate-300 p-1 text-center font-mono">{c.exam1 ?? '—'}</td>
                      <td className="border border-slate-300 p-1 text-center font-mono">{c.exam2 ?? '—'}</td>
                      <td className="border border-slate-300 p-1 text-center font-mono">{c.exam3 ?? '—'}</td>
                      <td className="border border-slate-300 p-1 text-center font-mono">{c.exam4 ?? '—'}</td>
                      <td className="border border-slate-300 p-1.5 text-center font-bold">
                        {c.status === 'متمكن'
                          ? 'متمكن منها'
                          : c.status === 'غير متمكن'
                          ? 'غير متمكن منها'
                          : 'في طور التمكن'}
                      </td>
                      <td className="border border-slate-300 p-1.5 text-center font-mono font-bold">
                        {c.supportSessionsCount || 0}
                      </td>
                      <td className="border border-slate-300 p-1.5">{c.supportSessionsNotes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {draft.generalObservations && (
              <div className="border border-slate-300 p-2 rounded text-[11px]">
                <strong className="block mb-0.5">ملاحظات وتوجيهات الحراسة العامة:</strong>
                <p>{draft.generalObservations}</p>
              </div>
            )}

            <div className="grid grid-cols-3 gap-4 pt-6 text-center text-xs font-bold">
              <div>
                <div>توقيع الأستاذ(ة) المشرف:</div>
                <div className="h-14"></div>
              </div>
              <div>
                <div>توقيع الحارس العام للخارجية:</div>
                <div className="text-[10px] text-slate-500 font-normal">{schoolInfo.supervisorName}</div>
                <div className="h-10"></div>
              </div>
              <div>
                <div>تأشيرة وخاتم السيد مدير المؤسسة:</div>
                <div className="text-[10px] text-slate-500 font-normal">{schoolInfo.directorName}</div>
                <div className="h-10"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal: Add Subject */}
        {showAddSubjectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-lg p-4 max-w-sm w-full border border-slate-300 shadow-xl space-y-3 text-xs">
              <div className="flex items-center justify-between font-bold text-sm border-b pb-2">
                <span>{isFr ? 'Ajouter une matière' : 'إضافة مادة دراسية جديدة'}</span>
                <button type="button" onClick={() => setShowAddSubjectModal(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {isFr ? 'Nom de la matière' : 'اسم المادة أو النشاط:'}
                </label>
                <input
                  type="text"
                  required
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="مثال: الفلسفة، المعلوميات..."
                  className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddSubjectModal(false)}
                  className="px-3 py-1.5 font-bold text-slate-600 hover:bg-slate-100 rounded"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!newSubjectName.trim()) return;
                    const name = newSubjectName.trim();
                    const updatedDiag = [
                      ...draft.diagnosticResults,
                      {
                        subject: name,
                        masteryLevel: 'في طور التحكم' as const,
                        score: '',
                        difficulties: '',
                        remedialPlan: '',
                      },
                    ];
                    const updatedCont = [
                      ...draft.continuousAssessments,
                      {
                        subject: name,
                        exam1: null,
                        exam2: null,
                        exam3: null,
                        exam4: null,
                        status: 'في طور التمكن' as const,
                        supportSessionsCount: 0,
                        supportSessionsNotes: '',
                      },
                    ];
                    handleSaveDraft({
                      ...draft,
                      diagnosticResults: updatedDiag,
                      continuousAssessments: updatedCont,
                    });
                    setNewSubjectName('');
                    setShowAddSubjectModal(false);
                  }}
                  className="px-3 py-1.5 font-bold bg-blue-700 text-white rounded hover:bg-blue-800"
                >
                  {isFr ? 'Ajouter' : 'إضافة'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: Add Support Session */}
        {showAddSessionModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-lg p-4 max-w-md w-full border border-slate-300 shadow-xl space-y-3 text-xs">
              <div className="flex items-center justify-between font-bold text-sm border-b pb-2">
                <span>{isFr ? 'Enregistrer une séance de soutien' : 'تسجيل وتوثيق حصة دعم تربوي'}</span>
                <button type="button" onClick={() => setShowAddSessionModal(false)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">{isFr ? 'Matière' : 'المادة:'}</label>
                  <select
                    value={sessionSubject}
                    onChange={(e) => setSessionSubject(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    {(draft.continuousAssessments || []).map((c) => (
                      <option key={c.subject} value={c.subject}>
                        {c.subject}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">{isFr ? 'Date' : 'تاريخ الحصة:'}</label>
                  <input
                    type="date"
                    value={sessionDate}
                    onChange={(e) => setSessionDate(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    {isFr ? 'Nombre de séances' : 'عدد الحصص:'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={sessionCount}
                    onChange={(e) => setSessionCount(Number(e.target.value) || 1)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded"
                  />
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    {isFr ? 'Enseignant(e)' : 'الأستاذ(ة) المؤطر(ة):'}
                  </label>
                  <select
                    value={sessionTeacher}
                    onChange={(e) => setSessionTeacher(e.target.value)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    {teacherOptions.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    {isFr ? 'Type de soutien' : 'طبيعة الدعم:'}
                  </label>
                  <select
                    value={sessionType}
                    onChange={(e) => setSessionType(e.target.value as any)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    <option value="دعم مؤسساتي">دعم مؤسساتي</option>
                    <option value="دعم مدمج">دعم مدمج داخل الفصل</option>
                    <option value="دعم فردي">دعم فردي خاص</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-700 font-bold mb-1">{isFr ? 'Résultat' : 'أثر الدعم:'}</label>
                  <select
                    value={sessionOutcome}
                    onChange={(e) => setSessionOutcome(e.target.value as any)}
                    className="w-full px-2 py-1.5 border border-slate-300 rounded bg-white"
                  >
                    <option value="تحسن ملحوظ">تحسن ملحوظ</option>
                    <option value="في طور التحسن">في طور التحسن</option>
                    <option value="مستقر">مستقر</option>
                    <option value="يحتاج دعم إضافي">يحتاج دعم إضافي</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-slate-700 font-bold mb-1">{isFr ? 'Remarques' : 'ملاحظات:'}</label>
                  <input
                    type="text"
                    value={sessionNotes}
                    onChange={(e) => setSessionNotes(e.target.value)}
                    placeholder="موضوع الدرس المعالج، تفاعل التلميذ..."
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddSessionModal(false)}
                  className="px-3 py-1.5 font-bold text-slate-600 hover:bg-slate-100 rounded"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const newSession: SupportSessionRecord = {
                      id: `SES-${Date.now()}`,
                      subject: sessionSubject,
                      date: sessionDate,
                      sessionCount,
                      teacherName: sessionTeacher || teacherOptions[0] || 'أستاذ المادة',
                      supportType: sessionType,
                      outcome: sessionOutcome,
                      notes: sessionNotes.trim(),
                    };
                    const updatedSessions = [newSession, ...draft.supportSessions];
                    const updatedAssessments = draft.continuousAssessments.map((ca) => {
                      if (ca.subject === sessionSubject) {
                        return {
                          ...ca,
                          supportSessionsCount: (ca.supportSessionsCount || 0) + sessionCount,
                        };
                      }
                      return ca;
                    });
                    handleSaveDraft({
                      ...draft,
                      supportSessions: updatedSessions,
                      continuousAssessments: updatedAssessments,
                    });
                    setShowAddSessionModal(false);
                    setSessionNotes('');
                  }}
                  className="px-3 py-1.5 font-bold bg-emerald-700 text-white rounded hover:bg-emerald-800"
                >
                  {isFr ? 'Enregistrer' : 'حفظ الحصة'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
