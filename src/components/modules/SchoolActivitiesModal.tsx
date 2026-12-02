import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Layers,
  Plus,
  Printer,
  Search,
  Sparkles,
  Trash2,
  Users,
  Edit,
  X,
  FileText,
  CalendarCheck,
  Tag,
  Building,
} from 'lucide-react';
import type { SchoolActivity, SchoolInfo, StaffMember, Student } from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';
import { FEATURES } from '../../config/buildConfig';

const ACTIVITY_TYPES = [
  'ثقافي وأدبي',
  'علمي وتكنولوجي',
  'بيئي وصحي',
  'فني وموسيقي',
  'مسرحي وتعبيري',
  'رياضي وتنافسي',
  'وطني ومدني',
  'توعوي وتحسيسي',
  'ورشة مهارات وقراءة',
  'ندوة أو لقاء مفتوح',
];

const COMMON_OCCASIONS = [
  'ذكرى المسيرة الخضراء المظفرة',
  'عيد الاستقلال المجيد',
  'اليوم العالمي للمدرس (5 أكتوبر)',
  'اليوم الوطني للسلامة الطرقية (18 فبراير)',
  'اليوم العالمي للأرض والبيئة',
  'أسبوع القراءة وتحدي القراءة العربي',
  'الأسبوع الوطني للعلوم',
  'اليوم العالمي لحقوق الطفل',
  'الأبواب المفتوحة ونهاية الأسدوس الأول',
  'الحفل الختامي لتتويج المتفوقين',
  'نشاط دوري للأندية التربوية',
];

interface SchoolActivitiesModalProps {
  activities: SchoolActivity[];
  staffMembers: StaffMember[];
  students: Student[];
  schoolInfo: SchoolInfo;
  onAddActivity: (activity: SchoolActivity) => void;
  onUpdateActivity: (activity: SchoolActivity) => void;
  onDeleteActivity: (id: string) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

export const SchoolActivitiesModule: React.FC<SchoolActivitiesModalProps> = ({
  activities = [],
  staffMembers = [],
  students = [],
  schoolInfo,
  onAddActivity,
  onUpdateActivity,
  onDeleteActivity,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const safeActivities: SchoolActivity[] = Array.isArray(activities) ? activities : [];
  const safeStaff: StaffMember[] = Array.isArray(staffMembers) ? staffMembers : [];
  const safeStudents: Student[] = Array.isArray(students) ? students : [];

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('الكل');

  // Form states (Add / Edit)
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState<SchoolActivity | null>(null);

  // 9 Required Fields
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10)); // 1. التاريخ
  const [activityType, setActivityType] = useState(ACTIVITY_TYPES[0]); // 2. نوع النشاط
  const [occasion, setOccasion] = useState(COMMON_OCCASIONS[0]); // 3. المناسبة
  const [proposedActivities, setProposedActivities] = useState(''); // 4. الأنشطة المقترحة
  const [completionDate, setCompletionDate] = useState(new Date().toISOString().slice(0, 10)); // 5. تاريخ الإنجاز
  const [sessionsCount, setSessionsCount] = useState<string>('حصتان'); // 6. عدد الحصص
  const [supervisorTeacher, setSupervisorTeacher] = useState(''); // 7. الأستاذ(ة) المؤطر(ة)
  const [participatingStudents, setParticipatingStudents] = useState(''); // 8. التلاميذ المشاركون
  const [notes, setNotes] = useState(''); // 9. الملاحظات

  // Printable Register and Report Area Ref
  const printAreaRef = useRef<HTMLDivElement>(null);
  const singleReportPrintRef = useRef<HTMLDivElement>(null);
  const [selectedForReport, setSelectedForReport] = useState<SchoolActivity | null>(null);

  // Teachers list
  const teacherOptions = useMemo(() => {
    const list = safeStaff.filter((m) => m && (m.category === 'أستاذ' || m.category === 'إداري'));
    return list.length > 0 ? list.map((m) => m.fullName) : ['ذ. رشيد العلمي', 'ذة. فاطمة الزهراء'];
  }, [safeStaff]);

  // Reset form
  const resetForm = () => {
    setEditingItem(null);
    setDate(new Date().toISOString().slice(0, 10));
    setActivityType(ACTIVITY_TYPES[0]);
    setOccasion(COMMON_OCCASIONS[0]);
    setProposedActivities('');
    setCompletionDate(new Date().toISOString().slice(0, 10));
    setSessionsCount('حصتان');
    setSupervisorTeacher(teacherOptions[0] || '');
    setParticipatingStudents('');
    setNotes('');
  };

  const handleOpenAdd = () => {
    resetForm();
    setShowModal(true);
  };

  const handleOpenEdit = (item: SchoolActivity) => {
    setEditingItem(item);
    setDate(item.date);
    setActivityType(item.activityType);
    setOccasion(item.occasion);
    setProposedActivities(item.proposedActivities);
    setCompletionDate(item.completionDate);
    setSessionsCount(String(item.sessionsCount));
    setSupervisorTeacher(item.supervisorTeacher);
    setParticipatingStudents(item.participatingStudents);
    setNotes(item.notes);
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!proposedActivities.trim()) {
      onNotify?.(isFr ? 'Veuillez saisir les activités proposées' : 'يرجى إدخال الأنشطة المقترحة', 'info');
      return;
    }

    const payload: SchoolActivity = {
      id: editingItem?.id ?? `ACT-${Date.now()}`,
      date,
      activityType,
      occasion,
      proposedActivities: proposedActivities.trim(),
      completionDate,
      sessionsCount,
      supervisorTeacher: supervisorTeacher.trim() || teacherOptions[0] || 'أستاذ منسق',
      participatingStudents: participatingStudents.trim() || 'تلاميذ المؤسسة',
      notes: notes.trim(),
      createdAt: editingItem?.createdAt ?? new Date().toISOString().slice(0, 10),
    };

    if (editingItem) {
      onUpdateActivity(payload);
      onNotify?.(isFr ? 'Activité modifiée' : 'تم تعديل النشاط بنجاح', 'success');
    } else {
      onAddActivity(payload);
      onNotify?.(isFr ? 'Activité enregistrée' : 'تم تسجيل النشاط بنجاح', 'success');
    }

    setShowModal(false);
    resetForm();
  };

  // Filtered activities
  const filteredActivities = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    return safeActivities.filter((act) => {
      if (!act) return false;
      const matchType = typeFilter === 'الكل' || act.activityType === typeFilter;
      const matchQuery =
        !q ||
        (act.occasion || '').toLowerCase().includes(q) ||
        (act.proposedActivities || '').toLowerCase().includes(q) ||
        (act.supervisorTeacher || '').toLowerCase().includes(q) ||
        (act.participatingStudents || '').toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [safeActivities, typeFilter, searchQuery]);

  // Export to Excel (.xlsx)
  const handleExportExcel = () => {
    if (safeActivities.length === 0) {
      onNotify?.(isFr ? 'Aucune activité à exporter' : 'لا توجد أنشطة لتصديرها', 'info');
      return;
    }
    const rows = safeActivities.map((act, idx) => ({
      'الرقم الترتيبي': idx + 1,
      'تاريخ البرمجة': act.date,
      'نوع النشاط': act.activityType,
      'المناسبة': act.occasion,
      'الأنشطة المقترحة': act.proposedActivities,
      'تاريخ الإنجاز': act.completionDate,
      'عدد الحصص': act.sessionsCount,
      'الأستاذ(ة) المؤطر(ة)': act.supervisorTeacher,
      'التلاميذ المشاركون': act.participatingStudents,
      'الملاحظات': act.notes,
    }));
    exportRowsToExcel(
      rows,
      'الأنشطة_التربوية',
      `سجل_الأنشطة_التربوية_والثقافية_${schoolInfo?.institution || 'المؤسسة'}.xlsx`
    );
    onNotify?.(isFr ? 'Sceau Excel exporté avec succès' : 'تم تصدير سجل الأنشطة إلى Excel بنجاح', 'success');
  };

  // Print Full Register
  const handlePrintRegister = () => {
    printDocument({
      element: printAreaRef.current,
      title: isFr
        ? `Registre_Activites_${schoolInfo.institution}`
        : `سجل_الأنشطة_التربوية_والثقافية_${schoolInfo.institution}`,
    });
  };

  // Print Single Activity Report
  const handlePrintSingleReport = (act: SchoolActivity) => {
    setSelectedForReport(act);
    setTimeout(() => {
      printDocument({
        element: singleReportPrintRef.current,
        title: isFr
          ? `Rapport_Activite_${act.occasion}`
          : `تقرير_نشاط_${act.occasion}`,
      });
    }, 100);
  };

  return (
    <ModuleModal
      title={isFr ? 'Activités éducatives et culturelles' : 'الأنشطة التربوية والثقافية'}
      subtitle={
        isFr
          ? 'Registre officiel des activités de la vie scolaire, clubs et manifestations éducatives'
          : 'سجل توثيق أنشطة الحياة المدرسية والأندية التربوية والتظاهرات الثقافية والرياضية'
      }
      onClose={onClose}
      maxWidthClass="max-w-7xl"
    >
      <div className="flex flex-col h-full space-y-3.5">
        {/* Top Action & Filter Bar */}
        <div className="bg-slate-100 border border-slate-300 rounded-lg p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute right-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isFr ? 'Rechercher une activité...' : 'بحث بالمناسبة، الأنشطة، الأستاذ...'}
                className="pr-8 pl-3 py-1.5 text-xs border border-slate-300 rounded bg-white w-52 sm:w-64 focus:outline-none"
              />
            </div>

            {/* Type Filter */}
            <div className="flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded border border-slate-300">
              <span className="text-xs font-bold text-slate-600">{isFr ? 'Type:' : 'النوع:'}</span>
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="الكل">{isFr ? 'Tous les types' : 'جميع الأنواع'}</option>
                {ACTIVITY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            {FEATURES.activitiesEdit && (
              <button
                type="button"
                onClick={handleOpenAdd}
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isFr ? 'Nouvelle activité' : 'تسجيل نشاط جديد'}</span>
              </button>
            )}
            {FEATURES.activitiesPrintExport && (
              <>
                <button
                  type="button"
                  onClick={handleExportExcel}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shadow-sm"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Excel' : 'تصدير Excel'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintRegister}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded cursor-pointer shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isFr ? 'Imprimer le registre' : 'طباعة سجل الأنشطة'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quick Stats Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
          <div className="p-2.5 bg-white border border-slate-300 rounded-lg shadow-sm">
            <div className="text-[11px] font-bold text-slate-600">
              {isFr ? 'Total des activités' : 'مجموع الأنشطة المسجلة'}
            </div>
            <div className="text-xl font-extrabold text-blue-900 font-mono">
              {safeActivities.length}
            </div>
          </div>
          <div className="p-2.5 bg-emerald-50 border border-emerald-300 rounded-lg shadow-sm">
            <div className="text-[11px] font-bold text-emerald-800">
              {isFr ? 'Activités réalisées' : 'أنشطة منجزة بالفعل'}
            </div>
            <div className="text-xl font-extrabold text-emerald-700 font-mono">
              {safeActivities.filter((a) => a && a.completionDate).length}
            </div>
          </div>
          <div className="p-2.5 bg-amber-50 border border-amber-300 rounded-lg shadow-sm">
            <div className="text-[11px] font-bold text-amber-800">
              {isFr ? 'Types représentés' : 'تنوع المجالات والأندية'}
            </div>
            <div className="text-xl font-extrabold text-amber-700 font-mono">
              {new Set(safeActivities.map((a) => a?.activityType).filter(Boolean)).size}
            </div>
          </div>
          <div className="p-2.5 bg-purple-50 border border-purple-300 rounded-lg shadow-sm">
            <div className="text-[11px] font-bold text-purple-800">
              {isFr ? 'Enseignants mobilisés' : 'الأساتذة المؤطرون'}
            </div>
            <div className="text-xl font-extrabold text-purple-700 font-mono">
              {new Set(safeActivities.map((a) => a?.supervisorTeacher).filter(Boolean)).size}
            </div>
          </div>
        </div>

        {/* Activities Table */}
        <div className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-sm flex-1 flex flex-col">
          <div className="overflow-x-auto flex-1 max-h-[58vh]">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="bg-slate-100 border-b border-slate-300 text-slate-700 font-bold sticky top-0 z-10">
                <tr>
                  <th className="p-2.5 w-10 text-center">#</th>
                  <th className="p-2.5 w-24">{isFr ? 'Date' : 'التاريخ'}</th>
                  <th className="p-2.5 w-28">{isFr ? 'Type' : 'نوع النشاط'}</th>
                  <th className="p-2.5 w-40">{isFr ? 'Occasion' : 'المناسبة'}</th>
                  <th className="p-2.5 w-1/4">{isFr ? 'Activités proposées' : 'الأنشطة المقترحة'}</th>
                  <th className="p-2.5 w-24 text-center">{isFr ? 'Date réalis.' : 'تاريخ الإنجاز'}</th>
                  <th className="p-2.5 w-20 text-center">{isFr ? 'Séances' : 'عدد الحصص'}</th>
                  <th className="p-2.5 w-32">{isFr ? 'Enseignant(e)' : 'الأستاذ(ة) المؤطر(ة)'}</th>
                  <th className="p-2.5 w-32">{isFr ? 'Participants' : 'التلاميذ المشاركون'}</th>
                  <th className="p-2.5">{isFr ? 'Observations' : 'الملاحظات'}</th>
                  <th className="p-2.5 text-center w-24">{isFr ? 'Actions' : 'إجراءات'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredActivities.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400 font-semibold">
                      {isFr
                        ? 'Aucune activité trouvée dans le registre.'
                        : 'لم يتم العثور على أي نشاط مطابق في السجل. انقر على «تسجيل نشاط جديد» لإضافة نشاط.'}
                    </td>
                  </tr>
                ) : (
                  filteredActivities.map((act, index) => (
                    <tr key={act.id} className="hover:bg-blue-50/50 transition-colors align-top">
                      <td className="p-2.5 text-center font-bold text-slate-400 font-mono">
                        {index + 1}
                      </td>
                      <td className="p-2.5 font-mono text-slate-700 whitespace-nowrap">
                        {act.date}
                      </td>
                      <td className="p-2.5">
                        <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-800 border border-blue-200 inline-block">
                          {act.activityType}
                        </span>
                      </td>
                      <td className="p-2.5 font-bold text-slate-900">{act.occasion}</td>
                      <td className="p-2.5 text-slate-800 font-medium leading-relaxed">
                        {act.proposedActivities}
                      </td>
                      <td className="p-2.5 text-center font-mono text-emerald-800 font-bold whitespace-nowrap">
                        {act.completionDate || '—'}
                      </td>
                      <td className="p-2.5 text-center font-semibold text-slate-700">
                        {act.sessionsCount}
                      </td>
                      <td className="p-2.5 font-semibold text-slate-800">
                        {act.supervisorTeacher}
                      </td>
                      <td className="p-2.5 text-slate-700 text-[11px]">
                        {act.participatingStudents}
                      </td>
                      <td className="p-2.5 text-slate-600 text-[11px] italic">
                        {act.notes || '—'}
                      </td>
                      <td className="p-2.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {FEATURES.activitiesPrintExport && (
                            <button
                              type="button"
                              onClick={() => handlePrintSingleReport(act)}
                              className="p-1 text-slate-700 hover:bg-slate-100 rounded cursor-pointer"
                              title={isFr ? 'Imprimer rapport' : 'طباعة تقرير النشاط'}
                            >
                              <FileText className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {FEATURES.activitiesEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(act)}
                                className="p-1 text-blue-700 hover:bg-blue-50 rounded cursor-pointer"
                                title={isFr ? 'Modifier' : 'تعديل'}
                              >
                                <Edit className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteActivity(act.id);
                                  onNotify?.(isFr ? 'Activité supprimée' : 'تم حذف النشاط من السجل', 'info');
                                }}
                                className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                title={isFr ? 'Supprimer' : 'حذف'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                          {!FEATURES.activitiesPrintExport && !FEATURES.activitiesEdit && (
                            <span className="text-slate-400 text-xs">—</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Modal: Add or Edit Activity (The 9 Fields) */}
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-lg p-5 max-w-2xl w-full border border-slate-300 shadow-2xl space-y-4 text-xs max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between font-bold text-sm border-b pb-2.5">
                <span className="flex items-center gap-1.5 text-slate-900">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>
                    {editingItem
                      ? isFr
                        ? "Modifier l'activité éducative / culturelle"
                        : 'تعديل بيانات النشاط التربوي / الثقافي'
                      : isFr
                      ? 'Enregistrer une nouvelle activité éducative / culturelle'
                      : 'تسجيل وتوثيق نشاط تربوي وثقافي جديد'}
                  </span>
                </span>
                <button type="button" onClick={() => setShowModal(false)} className="p-1 hover:bg-slate-100 rounded">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* 1. التاريخ */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      1. {isFr ? 'Date de programmation' : 'التاريخ (تاريخ الاقتراح / البرمجة):'}
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
                    />
                  </div>

                  {/* 2. نوع النشاط */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      2. {isFr ? "Type d'activité" : 'نوع النشاط:'}
                    </label>
                    <select
                      value={activityType}
                      onChange={(e) => setActivityType(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white font-semibold"
                    >
                      {ACTIVITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. المناسبة */}
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-bold mb-1">
                      3. {isFr ? 'Occasion / Événement' : 'المناسبة:'}
                    </label>
                    <input
                      type="text"
                      required
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      placeholder="مثال: ذكرى المسيرة الخضراء، أسبوع القراءة..."
                      list="occasions-list"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-bold text-slate-900"
                    />
                    <datalist id="occasions-list">
                      {COMMON_OCCASIONS.map((occ) => (
                        <option key={occ} value={occ} />
                      ))}
                    </datalist>
                  </div>

                  {/* 4. الأنشطة المقترحة */}
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-bold mb-1">
                      4. {isFr ? 'Activités proposées' : 'الأنشطة المقترحة (وصف تفصيلي للفقرات والورشات):'}
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={proposedActivities}
                      onChange={(e) => setProposedActivities(e.target.value)}
                      placeholder="صف هنا محتوى النشاط والفقرات المبرمجة بالتفصيل..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded focus:outline-none"
                    />
                  </div>

                  {/* 5. تاريخ الإنجاز */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      5. {isFr ? 'Date de réalisation' : 'تاريخ الإنجاز (التنفيذ الفعلي):'}
                    </label>
                    <input
                      type="date"
                      value={completionDate}
                      onChange={(e) => setCompletionDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded font-mono"
                    />
                  </div>

                  {/* 6. عدد الحصص */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      6. {isFr ? 'Nombre de séances' : 'عدد الحصص (أو الساعات):'}
                    </label>
                    <input
                      type="text"
                      value={sessionsCount}
                      onChange={(e) => setSessionsCount(e.target.value)}
                      placeholder="مثال: حصتان، 3 حصص..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                    />
                  </div>

                  {/* 7. الأستاذ(ة) المؤطر(ة) */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      7. {isFr ? 'Enseignant(e) encadrant(e)' : 'الأستاذ(ة) المؤطر(ة):'}
                    </label>
                    <input
                      type="text"
                      value={supervisorTeacher}
                      onChange={(e) => setSupervisorTeacher(e.target.value)}
                      placeholder="اختر أو اكتب اسم الأستاذ..."
                      list="teachers-list"
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                    />
                    <datalist id="teachers-list">
                      {teacherOptions.map((teach) => (
                        <option key={teach} value={teach} />
                      ))}
                    </datalist>
                  </div>

                  {/* 8. التلاميذ المشاركون */}
                  <div>
                    <label className="block text-slate-700 font-bold mb-1">
                      8. {isFr ? 'Élèves participants' : 'التلاميذ المشاركون (أو الفئة المستهدفة):'}
                    </label>
                    <input
                      type="text"
                      value={participatingStudents}
                      onChange={(e) => setParticipatingStudents(e.target.value)}
                      placeholder="مثال: تلاميذ الثالثة إعدادي، أعضاء نادي القراءة..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                    />
                  </div>

                  {/* 9. الملاحظات */}
                  <div className="sm:col-span-2">
                    <label className="block text-slate-700 font-bold mb-1">
                      9. {isFr ? 'Observations / Évaluation' : 'الملاحظات (تقييم المخرجات والتوصيات):'}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="مستوى الانخراط، الصعوبات، المقترحات المستقبلية..."
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded"
                  >
                    {isFr ? 'Annuler' : 'إلغاء'}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold bg-blue-700 text-white rounded hover:bg-blue-800 cursor-pointer shadow-sm"
                  >
                    {editingItem
                      ? isFr
                        ? 'Mettre à jour'
                        : 'تحديث بيانات النشاط'
                      : isFr
                      ? 'Enregistrer'
                      : 'حفظ النشاط بالسجل'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* PRINTABLE AREA 1: سجل الأنشطة التربوية والثقافية السنوي                    */}
        {/* ========================================================================= */}
        <div className="hidden">
          <div ref={printAreaRef} className="p-6 bg-white text-slate-900 space-y-4 print:block text-xs">
            {/* Header */}
            <div className="border-b-2 border-slate-800 pb-3 flex items-center justify-between">
              <div className="text-center font-bold space-y-0.5 text-[11px]">
                <div>المملكة المغربية</div>
                <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                <div>أكاديمية: {schoolInfo.academy}</div>
                <div>المديرية الإقليمية: {schoolInfo.directorate}</div>
                <div>مؤسسة: {schoolInfo.institution}</div>
              </div>
              <div className="text-center">
                <div className="text-base font-extrabold text-slate-900 border-2 border-slate-900 px-4 py-1.5 rounded-md bg-slate-50">
                  سجل الأنشطة التربوية والثقافية
                </div>
                <div className="text-xs font-bold text-slate-600 mt-1">
                  الموسم الدراسي: {schoolInfo.academicYear}
                </div>
              </div>
              <div className="text-center font-bold text-[11px] space-y-0.5">
                <div>الحراسة العامة للخارجية</div>
                <div>مكتب الحياة المدرسية والأنشطة</div>
                <div>تاريخ الطباعة: {new Date().toLocaleDateString('fr-MA')}</div>
              </div>
            </div>

            {/* Table */}
            <table className="w-full text-right border-collapse border border-slate-400 text-[10px]">
              <thead>
                <tr className="bg-slate-100 border-b border-slate-400">
                  <th className="border border-slate-300 p-1.5 text-center w-8">#</th>
                  <th className="border border-slate-300 p-1.5 w-20">التاريخ</th>
                  <th className="border border-slate-300 p-1.5 w-24">نوع النشاط</th>
                  <th className="border border-slate-300 p-1.5 w-32">المناسبة</th>
                  <th className="border border-slate-300 p-1.5">الأنشطة المقترحة</th>
                  <th className="border border-slate-300 p-1.5 w-20 text-center">تاريخ الإنجاز</th>
                  <th className="border border-slate-300 p-1.5 w-16 text-center">عدد الحصص</th>
                  <th className="border border-slate-300 p-1.5 w-28">الأستاذ(ة) المؤطر(ة)</th>
                  <th className="border border-slate-300 p-1.5 w-28">التلاميذ المشاركون</th>
                  <th className="border border-slate-300 p-1.5 w-32">الملاحظات</th>
                </tr>
              </thead>
              <tbody>
                {safeActivities.map((act, idx) => (
                  <tr key={act.id} className="border-b border-slate-300">
                    <td className="border border-slate-300 p-1.5 text-center font-bold">{idx + 1}</td>
                    <td className="border border-slate-300 p-1.5 font-mono">{act.date}</td>
                    <td className="border border-slate-300 p-1.5 font-bold">{act.activityType}</td>
                    <td className="border border-slate-300 p-1.5 font-bold">{act.occasion}</td>
                    <td className="border border-slate-300 p-1.5">{act.proposedActivities}</td>
                    <td className="border border-slate-300 p-1.5 text-center font-mono">{act.completionDate}</td>
                    <td className="border border-slate-300 p-1.5 text-center">{act.sessionsCount}</td>
                    <td className="border border-slate-300 p-1.5 font-semibold">{act.supervisorTeacher}</td>
                    <td className="border border-slate-300 p-1.5">{act.participatingStudents}</td>
                    <td className="border border-slate-300 p-1.5">{act.notes || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-8 pt-8 text-center text-xs font-bold">
              <div>
                <div>توقيع وخاتم الحارس العام للخارجية:</div>
                <div className="text-[10px] text-slate-500 font-normal">{schoolInfo.supervisorName}</div>
                <div className="h-12"></div>
              </div>
              <div>
                <div>تأشيرة وخاتم السيد مدير المؤسسة:</div>
                <div className="text-[10px] text-slate-500 font-normal">{schoolInfo.directorName}</div>
                <div className="h-12"></div>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* PRINTABLE AREA 2: تقرير نشاط تربوي وثقافي فردي                            */}
        {/* ========================================================================= */}
        <div className="hidden">
          {selectedForReport && (
            <div ref={singleReportPrintRef} className="p-8 bg-white text-slate-900 space-y-5 print:block text-xs">
              <div className="border-b-2 border-slate-800 pb-3 flex items-center justify-between">
                <div className="text-center font-bold text-[11px]">
                  <div>المملكة المغربية</div>
                  <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                  <div>مؤسسة: {schoolInfo.institution}</div>
                </div>
                <div className="text-center">
                  <div className="text-sm font-extrabold border-2 border-slate-800 px-4 py-1.5 rounded bg-slate-50">
                    تقرير حول إنجاز نشاط تربوي وثقافي
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 mt-1">
                    الموسم الدراسي: {schoolInfo.academicYear}
                  </div>
                </div>
                <div className="text-center font-bold text-[11px]">
                  <div>الحراسة العامة للخارجية</div>
                  <div>مكتب الحياة المدرسية</div>
                </div>
              </div>

              {/* Activity Card */}
              <div className="border border-slate-400 rounded-lg p-4 space-y-3 bg-slate-50">
                <div className="grid grid-cols-2 gap-3 text-xs font-bold">
                  <div>المناسبة المنظم في إطارها النشاط: <span className="font-extrabold text-blue-900">{selectedForReport.occasion}</span></div>
                  <div>نوع النشاط ومجاله: <span className="font-extrabold">{selectedForReport.activityType}</span></div>
                  <div>تاريخ البرمجة: <span className="font-mono">{selectedForReport.date}</span></div>
                  <div>تاريخ الإنجاز الفعلي: <span className="font-mono text-emerald-800">{selectedForReport.completionDate}</span></div>
                  <div>عدد الحصص المخصصة: <span className="font-mono">{selectedForReport.sessionsCount}</span></div>
                  <div>الأستاذ(ة) المؤطر(ة): <span className="font-extrabold">{selectedForReport.supervisorTeacher}</span></div>
                </div>

                <div className="border-t border-slate-300 pt-2">
                  <strong className="block mb-1">الأنشطة المنجزة والفقرات المقترحة:</strong>
                  <p className="bg-white p-2.5 rounded border border-slate-200 text-slate-800 leading-relaxed">
                    {selectedForReport.proposedActivities}
                  </p>
                </div>

                <div className="border-t border-slate-300 pt-2">
                  <strong className="block mb-1">التلاميذ المستفيدون والمشاركون:</strong>
                  <p className="bg-white p-2 rounded border border-slate-200 text-slate-800">
                    {selectedForReport.participatingStudents}
                  </p>
                </div>

                <div className="border-t border-slate-300 pt-2">
                  <strong className="block mb-1">الملاحظات وتقييم مخرجات النشاط:</strong>
                  <p className="bg-white p-2 rounded border border-slate-200 text-slate-800 italic">
                    {selectedForReport.notes || 'تم النشاط في ظروف تربوية ملائمة وحقق الأهداف المرجوة منه.'}
                  </p>
                </div>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-3 gap-4 pt-10 text-center text-xs font-bold">
                <div>
                  <div>توقيع الأستاذ(ة) المؤطر(ة):</div>
                  <div className="text-[10px] text-slate-500 font-normal">{selectedForReport.supervisorTeacher}</div>
                  <div className="h-14"></div>
                </div>
                <div>
                  <div>توقيع الحارس العام للخارجية:</div>
                  <div className="text-[10px] text-slate-500 font-normal">{schoolInfo.supervisorName}</div>
                  <div className="h-14"></div>
                </div>
                <div>
                  <div>تأشيرة وخاتم السيد مدير المؤسسة:</div>
                  <div className="text-[10px] text-slate-500 font-normal">{schoolInfo.directorName}</div>
                  <div className="h-14"></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </ModuleModal>
  );
};
