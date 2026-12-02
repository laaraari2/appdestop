import React, { useMemo, useState, useRef } from 'react';
import {
  Search,
  FolderCheck,
  FileSpreadsheet,
  Printer,
  GraduationCap,
  CheckSquare,
  UserCheck,
  Clock,
  FileCheck2,
  Plus,
  Trash2,
  Edit,
  X,
  AlertTriangle,
  Camera,
  Building2,
  FileText,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ShieldAlert,
  MessageCircle,
  Maximize2,
  Phone,
  Users,
  Award,
  ExternalLink,
  ChevronRight,
  ChevronLeft,
  Download,
} from 'lucide-react';
import type {
  SchoolInfo,
  Student,
  StudentBehaviorRecord,
  EntryPermission,
  MonthlyAbsenceStore,
} from '../../types/school';
import { exportRowsToExcel, resizeStaffPhotoFile } from '../../utils/excelUtils';
import { printDocument, exportElementToPdf, triggerDirectBrowserPrint } from '../../utils/printUtils';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from '../../utils/moroccanEmblem';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

/* Reusable Student Form Modal for Add/Edit */
interface StudentFormModalProps {
  initial?: Student | null;
  classes: string[];
  currentInstitution?: string;
  isFr: boolean;
  onSave: (student: Student) => void;
  onClose: () => void;
}

const StudentFormModal: React.FC<StudentFormModalProps> = ({
  initial,
  classes,
  currentInstitution,
  isFr,
  onSave,
  onClose,
}) => {
  const [massarCode, setMassarCode] = useState(initial?.massarCode ?? '');
  const [lastName, setLastName] = useState(initial?.lastName ?? '');
  const [firstName, setFirstName] = useState(initial?.firstName ?? '');
  const [className, setClassName] = useState(initial?.className ?? (classes[1] || 'جذع مشترك علوم 1'));
  const [level, setLevel] = useState(initial?.level ?? 'الجذع المشترك');
  const [birthDate, setBirthDate] = useState(initial?.birthDate ?? '2010-01-01');
  const [birthPlace, setBirthPlace] = useState(initial?.birthPlace ?? '');
  const [gender, setGender] = useState<'ذكر' | 'أنثى'>(initial?.gender ?? 'ذكر');
  const [status, setStatus] = useState<Student['status']>(initial?.status ?? 'متمدرس');
  const [photo, setPhoto] = useState(initial?.photo ?? '');
  const [originSchool, setOriginSchool] = useState(initial?.originSchool ?? '');
  const [destinationSchool, setDestinationSchool] = useState(initial?.destinationSchool ?? '');
  const [repeater, setRepeater] = useState<boolean>(initial?.repeater ?? false);
  const [fileNumber, setFileNumber] = useState(initial?.fileNumber ?? '');
  const [shelfCode, setShelfCode] = useState(initial?.shelfCode ?? '');
  const [guardianName, setGuardianName] = useState(initial?.guardianName ?? '');
  const [guardianPhone, setGuardianPhone] = useState(initial?.guardianPhone ?? '');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeStaffPhotoFile(file);
      setPhoto(dataUrl);
    } catch {
      // ignore
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lastName.trim() || !firstName.trim()) return;
    const student: Student = {
      id: initial?.id ?? `STU-${Date.now()}`,
      massarCode: massarCode.trim() || `D${Math.floor(100000000 + Math.random() * 900000000)}`,
      lastName: lastName.trim(),
      firstName: firstName.trim(),
      className: className.trim(),
      level: level.trim(),
      birthDate,
      birthPlace: birthPlace.trim(),
      gender,
      status,
      photo: photo || undefined,
      originSchool: status === 'وافد' ? originSchool.trim() : (status === 'متمدرس' ? (currentInstitution || initial?.originSchool) : initial?.originSchool),
      destinationSchool: status === 'مغادر' ? destinationSchool.trim() : undefined,
      repeater,
      fileNumber: fileNumber.trim() || String(Math.floor(1000 + Math.random() * 9000)),
      shelfCode: shelfCode.trim() || 'R-01',
      missingDocs: initial?.missingDocs ?? [],
      guardianName: guardianName.trim(),
      guardianPhone: guardianPhone.trim(),
      justifiedHours: initial?.justifiedHours ?? 0,
      unjustifiedHours: initial?.unjustifiedHours ?? 0,
      ccScore: initial?.ccScore ?? 0,
      examScore: initial?.examScore ?? 0,
      n4Score: initial?.n4Score ?? 0,
      conductScore: initial?.conductScore ?? 20,
    };
    onSave(student);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg border border-slate-300 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-800 text-white">
          <h3 className="font-bold text-sm">
            {initial ? (isFr ? "Modifier l'élève" : 'تعديل بيانات التلميذ') : (isFr ? 'Ajouter un nouvel élève' : 'إضافة تلميذ جديد')}
          </h3>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-700 rounded cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs sm:text-sm max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Nom' : 'النسب / العائلي'}</label>
              <input required type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Prénom' : 'الاسم الشخصي'}</label>
              <input required type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Code Massar' : 'رقم مسار'}</label>
              <input type="text" value={massarCode} onChange={(e) => setMassarCode(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" placeholder="D135..." />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Classe' : 'القسم'}</label>
              <input required type="text" value={className} onChange={(e) => setClassName(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Date de naissance' : 'تاريخ الازدياد'}</label>
              <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Lieu de naissance' : 'مكان الازدياد'}</label>
              <input type="text" value={birthPlace} onChange={(e) => setBirthPlace(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Genre' : 'الجنس'}</label>
              <select value={gender} onChange={(e) => setGender(e.target.value as 'ذكر' | 'أنثى')} className="w-full px-2.5 py-1.5 border rounded bg-white">
                <option value="ذكر">{isFr ? 'Masculin' : 'ذكر'}</option>
                <option value="أنثى">{isFr ? 'Féminin' : 'أنثى'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Statut' : 'الحالة'}</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as Student['status'])} className="w-full px-2.5 py-1.5 border rounded bg-white font-medium">
                <option value="متمدرس">{isFr ? 'Inscrit' : 'متمدرس'}</option>
                <option value="وافد">{isFr ? 'Arrivant' : 'وافد'}</option>
                <option value="مغادر">{isFr ? 'Partant' : 'مغادر'}</option>
              </select>
            </div>
            {status === 'وافد' && (
              <div className="col-span-2 bg-blue-50 p-2.5 rounded border border-blue-200">
                <label className="block text-xs font-bold text-blue-900 mb-1">
                  {isFr ? "Établissement d'origine (obligatoire)" : 'المؤسسة الأصلية التي وفد منها (إلزامي)'}
                </label>
                <input
                  required
                  type="text"
                  value={originSchool}
                  onChange={(e) => setOriginSchool(e.target.value)}
                  placeholder="مثال: ثانوية ابن بطوطة التأهيلية"
                  className="w-full px-2.5 py-1.5 border border-blue-300 rounded bg-white"
                />
              </div>
            )}
            {status === 'مغادر' && (
              <div className="col-span-2 bg-amber-50 p-2.5 rounded border border-amber-200">
                <label className="block text-xs font-bold text-amber-900 mb-1">
                  {isFr ? "Établissement d'accueil (obligatoire)" : 'المؤسسة المستقبلة التي غادر إليها (إلزامي)'}
                </label>
                <input
                  required
                  type="text"
                  value={destinationSchool}
                  onChange={(e) => setDestinationSchool(e.target.value)}
                  placeholder="مثال: ثانوية المسيرة الخضراء"
                  className="w-full px-2.5 py-1.5 border border-amber-300 rounded bg-white"
                />
              </div>
            )}
            <div className="col-span-2 flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded">
              {photo ? (
                <img src={photo} alt="Photo" className="w-12 h-12 rounded-full object-cover border border-slate-300" />
              ) : (
                <div className="w-12 h-12 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                  {firstName?.[0] || 'صورة'}
                </div>
              )}
              <div className="flex-1">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer">
                  <Camera className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Choisir la photo' : 'تحميل صورة التلميذ'}</span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {photo && (
                  <button type="button" onClick={() => setPhoto('')} className="mr-2 text-xs text-red-600 hover:underline">
                    {isFr ? 'Supprimer' : 'إزالة الصورة'}
                  </button>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Tuteur légal' : 'ولي الأمر'}</label>
              <input type="text" value={guardianName} onChange={(e) => setGuardianName(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Téléphone tuteur' : 'هاتف ولي الأمر'}</label>
              <input type="text" value={guardianPhone} onChange={(e) => setGuardianPhone(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'N° Dossier' : 'رقم الملف'}</label>
              <input type="text" value={fileNumber} onChange={(e) => setFileNumber(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Code Rayon' : 'رمز الرف'}</label>
              <input type="text" value={shelfCode} onChange={(e) => setShelfCode(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t">
            <button type="button" onClick={onClose} className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 border rounded cursor-pointer">
              {isFr ? 'Annuler' : 'إلغاء'}
            </button>
            <button type="submit" className="px-4 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-sm">
              {isFr ? 'Enregistrer' : 'حفظ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* 1. البحث عن التلاميذ */
export const StudentSearchModule: React.FC<{
  students: Student[];
  schoolInfo?: SchoolInfo;
  behaviorRecords?: StudentBehaviorRecord[];
  entryPermissions?: EntryPermission[];
  monthlyAbsence?: MonthlyAbsenceStore;
  onUpdateStudent: (updated: Student) => void;
  onAddStudent?: (student: Student) => void;
  onDeleteStudent?: (id: string) => void;
  onDeleteStudents?: (ids: string[]) => void;
  onQuickEntryPermission?: (student: Student) => void;
  onQuickPedagogicalTracking?: (student: Student) => void;
  onQuickBehaviorRecord?: (student: Student) => void;
  onQuickFileRequest?: (student: Student) => void;
  onQuickFileTransfer?: (student: Student) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}> = ({
  students,
  schoolInfo,
  behaviorRecords = [],
  entryPermissions = [],
  monthlyAbsence = {},
  onUpdateStudent,
  onAddStudent,
  onDeleteStudent,
  onDeleteStudents,
  onQuickEntryPermission,
  onQuickPedagogicalTracking,
  onQuickBehaviorRecord,
  onQuickFileRequest,
  onQuickFileTransfer,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const [query, setQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState('الكل');
  const [selectedStatus, setSelectedStatus] = useState('الكل');
  const [activeStudent, setActiveStudent] = useState<Student | null>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'absence' | 'behavior'>('info');
  const [showFullDossierModal, setShowFullDossierModal] = useState(false);
  const dossierPrintRef = useRef<HTMLDivElement>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const [statusPromptStudent, setStatusPromptStudent] = useState<{
    student: Student;
    targetStatus: 'وافد' | 'مغادر';
  } | null>(null);
  const [statusPromptSchoolName, setStatusPromptSchoolName] = useState('');
  const [statusPromptError, setStatusPromptError] = useState('');

  const studentBehaviors = useMemo(() => {
    if (!activeStudent) return [];
    return behaviorRecords.filter(
      (b) =>
        b.studentId === activeStudent.id ||
        (b.massarCode && b.massarCode === activeStudent.massarCode)
    );
  }, [behaviorRecords, activeStudent]);

  const studentPermissions = useMemo(() => {
    if (!activeStudent) return [];
    return entryPermissions.filter(
      (p) =>
        p.studentId === activeStudent.id ||
        (p.massarCode && p.massarCode === activeStudent.massarCode)
    );
  }, [entryPermissions, activeStudent]);

  const studentDelays = useMemo(() => {
    return studentPermissions.filter(
      (p) => p.reason?.includes('تأخر') || p.reason?.toLowerCase().includes('retard')
    );
  }, [studentPermissions]);

  const totalDelaysCount = (activeStudent?.delaysCount ?? 0) + studentDelays.length;
  const totalAbsenceHours = (activeStudent?.unjustifiedHours ?? 0) + (activeStudent?.justifiedHours ?? 0);

  const studentMonthlySummary = useMemo(() => {
    if (!activeStudent || !monthlyAbsence) return [];
    const list: {
      monthKey: string;
      monthLabel: string;
      unjustifiedHalves: number;
      justifiedHalves: number;
      lateCount: number;
      totalHalves: number;
      equivalentHours: number;
      marksDates: string[];
    }[] = [];

    const MONTH_LABELS_AR: Record<string, string> = {
      '2026-09': 'شتنبر 2026',
      '2026-10': 'أكتوبر 2026',
      '2026-11': 'نونبر 2026',
      '2026-12': 'دجنبر 2026',
      '2027-01': 'يناير 2027',
      '2027-02': 'فبراير 2027',
      '2027-03': 'مارس 2027',
      '2027-04': 'أبريل 2027',
      '2027-05': 'ماي 2027',
      '2027-06': 'يونيو 2027',
    };

    const MONTH_LABELS_FR: Record<string, string> = {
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

    const sortedMonthKeys = Object.keys(monthlyAbsence).sort();
    for (const mKey of sortedMonthKeys) {
      const entry = monthlyAbsence[mKey]?.entries?.[activeStudent.id];
      if (entry && (entry.unjustifiedHalves > 0 || entry.justifiedHalves > 0 || (entry.lateCount ?? 0) > 0)) {
        const marksDates: string[] = [];
        if (entry.dailyMarks) {
          const sortedSlots = Object.entries(entry.dailyMarks).sort((a, b) => a[0].localeCompare(b[0]));
          for (const [slot, type] of sortedSlots) {
            const [dayPadded, period] = slot.split('-');
            const periodStr = period === 'AM' ? (isFr ? 'Matin' : 'ص') : (isFr ? 'Soir' : 'م');
            const typeStr = type === 'u' ? (isFr ? 'Injustifié' : 'غير مبرر') : type === 'j' ? (isFr ? 'Justifié' : 'مبرر') : (isFr ? 'Retard' : 'تأخر');
            marksDates.push(`${dayPadded} (${periodStr}: ${typeStr})`);
          }
        }
        const totalHalves = entry.unjustifiedHalves + entry.justifiedHalves;
        list.push({
          monthKey: mKey,
          monthLabel: isFr ? (MONTH_LABELS_FR[mKey] || mKey) : (MONTH_LABELS_AR[mKey] || mKey),
          unjustifiedHalves: entry.unjustifiedHalves,
          justifiedHalves: entry.justifiedHalves,
          lateCount: entry.lateCount ?? 0,
          totalHalves,
          equivalentHours: totalHalves * 2,
          marksDates,
        });
      }
    }
    return list;
  }, [activeStudent, monthlyAbsence, isFr]);

  const handleWhatsAppGuardian = (phone: string, studentName: string, customMessage?: string) => {
    const raw = (phone || '').replace(/\D/g, '');
    if (!raw) {
      onNotify?.(isFr ? 'Numéro de téléphone non renseigné' : 'رقم هاتف ولي الأمر غير متوفر', 'info');
      return;
    }
    let clean = raw;
    if (clean.startsWith('0') && clean.length === 10) {
      clean = '212' + clean.substring(1);
    }
    const defaultText = `السلام عليكم ورحمة الله،\nمن إدارة ${schoolInfo?.institution || 'المؤسسة التعليمية'} (الحراسة العامة للخارجية).\nنحيطكم علماً بخصوص التلميذ(ة): ${studentName}، يرجى التواصل مع الإدارة. شكراً.`;
    const text = customMessage || defaultText;
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleStatusChangeRequest = (student: Student, newStatus: Student['status']) => {
    if (newStatus === 'متمدرس') {
      const updated: Student = {
        ...student,
        status: 'متمدرس',
        originSchool: schoolInfo?.institution || student.originSchool,
      };
      onUpdateStudent(updated);
      if (activeStudent?.id === student.id) {
        setActiveStudent(updated);
      }
      onNotify?.(
        isFr
          ? `Statut de ${student.lastName} ${student.firstName} changé à Inscrit`
          : `تم تغيير حالة التلميذ(ة) ${student.lastName} ${student.firstName} إلى متمدرس (${schoolInfo?.institution || 'المؤسسة الحالية'})`,
        'info'
      );
    } else if (newStatus === 'وافد' || newStatus === 'مغادر') {
      setStatusPromptStudent({ student, targetStatus: newStatus });
      setStatusPromptSchoolName(
        newStatus === 'وافد'
          ? (student.originSchool && student.originSchool !== schoolInfo?.institution ? student.originSchool : '')
          : (student.destinationSchool || '')
      );
      setStatusPromptError('');
    }
  };

  const handleActiveStudentPhotoUpload = async (
    student: Student,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeStaffPhotoFile(file);
      const updated = { ...student, photo: dataUrl };
      onUpdateStudent(updated);
      setActiveStudent(updated);
      onNotify?.(
        isFr ? 'Photo mise à jour avec succès' : `تم تحديث صورة ${student.lastName} ${student.firstName} بنجاح`,
        'success'
      );
    } catch {
      onNotify?.('تعذر قراءة ملف الصورة', 'info');
    } finally {
      e.target.value = '';
    }
  };

  const classes = useMemo(
    () => ['الكل', ...Array.from(new Set(students.map((s) => s.className)))],
    [students]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass !== 'الكل' && s.className !== selectedClass) return false;
      if (selectedStatus !== 'الكل' && s.status !== selectedStatus) return false;
      if (!q) return true;
      return (
        s.massarCode.toLowerCase().includes(q) ||
        `${s.firstName} ${s.lastName}`.toLowerCase().includes(q) ||
        `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
        s.guardianPhone.includes(q) ||
        s.fileNumber.toLowerCase().includes(q)
      );
    });
  }, [students, query, selectedClass, selectedStatus]);

  const displayedStudents = useMemo(() => filtered.slice(0, 120), [filtered]);

  const allDisplayedSelected =
    displayedStudents.length > 0 &&
    displayedStudents.every((s) => selectedIds.includes(s.id));

  const toggleSelectAllDisplayed = () => {
    if (allDisplayedSelected) {
      const displayedIdSet = new Set(displayedStudents.map((s) => s.id));
      setSelectedIds((prev) => prev.filter((id) => !displayedIdSet.has(id)));
    } else {
      const newSelected = new Set([...selectedIds, ...displayedStudents.map((s) => s.id)]);
      setSelectedIds(Array.from(newSelected));
    }
  };

  const toggleSelectStudent = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    const allFilteredIds = filtered.map((s) => s.id);
    setSelectedIds(Array.from(new Set([...selectedIds, ...allFilteredIds])));
  };

  return (
    <ModuleModal
      title={t('studentSearch')}
      subtitle={
        language === 'fr'
          ? `Base de données : ${students.length} élève(s) — Résultats : ${filtered.length}`
          : `قاعدة بيانات المؤسسة: ${students.length} تلميذ(ة) — نتائج البحث: ${filtered.length}`
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-3.5 border border-slate-300 rounded-md">
          <div className="md:col-span-2 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="w-full pr-9 pl-3 py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600"
              />
            </div>
            {onAddStudent && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shrink-0 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{isFr ? 'Ajouter' : 'إضافة تلميذ'}</span>
              </button>
            )}
          </div>
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white"
          >
            {classes.map((c) => (
              <option key={c} value={c}>
                {c === 'الكل' ? t('allClasses') : c}
              </option>
            ))}
          </select>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
          >
            <option value="الكل">{isFr ? 'Tous les statuts' : 'جميع الحالات'}</option>
            <option value="متمدرس">{isFr ? 'Inscrit' : 'متمدرس'}</option>
            <option value="وافد">{isFr ? 'Arrivant' : 'وافد'}</option>
            <option value="مغادر">{isFr ? 'Partant' : 'مغادر'}</option>
          </select>
        </div>

        {/* Bulk Selection Bar */}
        {selectedIds.length > 0 && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-extrabold text-xs sm:text-sm text-red-900">
                {isFr
                  ? `${selectedIds.length} élève(s) sélectionné(s)`
                  : `تم تحديد ${selectedIds.length} تلميذ(ة)`}
              </span>
              {selectedIds.length < filtered.length && (
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="text-xs text-blue-800 font-bold hover:underline cursor-pointer"
                >
                  {isFr
                    ? `Sélectionner tous les ${filtered.length} résultats filtrés`
                    : `تحديد جميع نتائج البحث (${filtered.length} تلميذ)`}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                {isFr ? 'Désélectionner tout' : 'إلغاء التحديد'}
              </button>
            </div>

            {(onDeleteStudents || onDeleteStudent) && (
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-red-700 hover:bg-red-800 text-white rounded cursor-pointer shadow-sm"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {isFr
                    ? `Supprimer la sélection (${selectedIds.length})`
                    : `حذف التلاميذ المحددين (${selectedIds.length})`}
                </span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-slate-300 rounded-md overflow-hidden">
            <div className="overflow-x-auto max-h-[55vh]">
              <table className="w-full text-xs sm:text-sm text-right">
                <thead className="bg-slate-100 text-slate-800 sticky top-0 border-b border-slate-300">
                  <tr>
                    <th className="p-2.5 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={allDisplayedSelected}
                        onChange={toggleSelectAllDisplayed}
                        className="w-4 h-4 rounded text-blue-600 cursor-pointer align-middle"
                        title={isFr ? 'Tout sélectionner' : 'تحديد / إلغاء تحديد الكل'}
                      />
                    </th>
                    <th className="p-2.5 w-12 text-center">{isFr ? 'Photo' : 'الصورة'}</th>
                    <th className="p-2.5">{t('massarCode')}</th>
                    <th className="p-2.5">{t('fullName')}</th>
                    <th className="p-2.5">{t('className')}</th>
                    <th className="p-2.5">{t('fileNumber')}</th>
                    <th className="p-2.5">{t('absenceHours')}</th>
                    <th className="p-2.5">{isFr ? 'Statut' : 'الحالة'}</th>
                    <th className="p-2.5">{isFr ? 'Établissement' : 'المؤسسة'}</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedStudents.map((s) => (
                    <tr
                      key={s.id}
                      onClick={() => setActiveStudent(s)}
                      className={`border-b border-slate-200 cursor-pointer transition-colors ${
                        activeStudent?.id === s.id
                          ? 'bg-amber-100'
                          : selectedIds.includes(s.id)
                          ? 'bg-red-50/60'
                          : 'hover:bg-sky-50'
                      }`}
                    >
                      <td className="p-2.5 w-10 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.id)}
                          onChange={() => toggleSelectStudent(s.id)}
                          className="w-4 h-4 rounded text-blue-600 cursor-pointer align-middle"
                        />
                      </td>
                      <td className="p-2 text-center" onClick={(e) => e.stopPropagation()}>
                        {s.photo ? (
                          <img
                            src={s.photo}
                            alt={`${s.lastName} ${s.firstName}`}
                            className="w-8 h-8 rounded-full object-cover border border-slate-300 mx-auto"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 font-extrabold text-[11px] flex items-center justify-center border border-slate-300 mx-auto">
                            {s.firstName?.[0] || 'ت'}
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 font-mono tabular-nums text-blue-800 font-semibold">
                        {s.massarCode}
                      </td>
                      <td className="p-2.5 font-bold">
                        {s.lastName} {s.firstName}
                      </td>
                      <td className="p-2.5">{s.className}</td>
                      <td className="p-2.5 tabular-nums">{s.fileNumber}</td>
                      <td className="p-2.5 tabular-nums text-red-700 font-semibold">
                        {s.unjustifiedHours + s.justifiedHours}
                      </td>
                      <td className="p-2.5" onClick={(e) => e.stopPropagation()}>
                        <select
                          value={s.status}
                          onChange={(e) => handleStatusChangeRequest(s, e.target.value as Student['status'])}
                          className={`text-xs font-bold px-2 py-1 rounded border cursor-pointer ${
                            s.status === 'متمدرس'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : s.status === 'وافد'
                              ? 'bg-blue-50 text-blue-800 border-blue-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          <option value="متمدرس">{isFr ? 'Inscrit' : 'متمدرس'}</option>
                          <option value="وافد">{isFr ? 'Arrivant' : 'وافد'}</option>
                          <option value="مغادر">{isFr ? 'Partant' : 'مغادر'}</option>
                        </select>
                      </td>
                      <td className="p-2.5 text-xs">
                        {s.status === 'متمدرس' ? (
                          <span className="text-slate-700 font-medium truncate block max-w-[150px]" title={schoolInfo?.institution || s.originSchool || ''}>
                            {schoolInfo?.institution || s.originSchool || (isFr ? 'Établissement actuel' : 'المؤسسة الحالية')}
                          </span>
                        ) : s.status === 'وافد' ? (
                          <span className="text-blue-800 font-semibold flex items-center gap-1 truncate max-w-[170px]" title={s.originSchool || ''}>
                            <span className="text-[10px] bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded font-bold shrink-0">
                              {isFr ? 'Origine:' : 'أصلية:'}
                            </span>
                            <span className="truncate">{s.originSchool || (isFr ? 'Non renseigné' : 'غير محددة')}</span>
                          </span>
                        ) : (
                          <span className="text-amber-900 font-semibold flex items-center gap-1 truncate max-w-[170px]" title={s.destinationSchool || s.originSchool || ''}>
                            <span className="text-[10px] bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded font-bold shrink-0">
                              {isFr ? 'Accueil:' : 'مستقبلة:'}
                            </span>
                            <span className="truncate">{s.destinationSchool || s.originSchool || (isFr ? 'Non renseigné' : 'غير محددة')}</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500">
                        {isFr ? 'Aucun résultat correspondant.' : 'لا توجد نتائج مطابقة لبحثك.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {filtered.length > 120 && (
              <div className="p-2 text-xs text-slate-500 bg-slate-50 border-t">
                {isFr ? `Affichage des 120 premiers résultats sur ${filtered.length}. Utilisez les filtres pour affiner.` : `يتم عرض أول 120 نتيجة من أصل ${filtered.length}. استخدم التصفية لتضييق البحث.`}
              </div>
            )}
          </div>

          {/* Student Detail Card */}
          <div className="bg-white border border-slate-300 rounded-md p-3 sm:p-4 flex flex-col">
            {activeStudent ? (
              <div className="space-y-3 text-sm">
                {/* Header: Photo + Name + Quick Actions */}
                <div className="flex items-start justify-between border-b pb-3 gap-2">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      {activeStudent.photo ? (
                        <img
                          src={activeStudent.photo}
                          alt={`${activeStudent.lastName} ${activeStudent.firstName}`}
                          className="w-13 h-13 rounded-full object-cover border-2 border-slate-300 shadow-xs"
                        />
                      ) : (
                        <div className="w-13 h-13 rounded-full bg-slate-200 text-slate-800 font-black text-lg flex items-center justify-center border-2 border-slate-300 shadow-xs">
                          {activeStudent.firstName?.[0] || 'ت'}
                        </div>
                      )}
                      <label
                        title={isFr ? 'Changer la photo' : 'تغيير صورة التلميذ'}
                        className="no-print mt-1 inline-flex items-center justify-center gap-0.5 w-13 py-0.5 bg-slate-100 hover:bg-blue-50 text-blue-800 border border-slate-300 rounded cursor-pointer text-[10px] font-bold"
                      >
                        <Camera className="w-2.5 h-2.5" />
                        <span>{isFr ? 'صورة' : 'صورة'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleActiveStudentPhotoUpload(activeStudent, e)}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-black text-base sm:text-lg text-slate-900 leading-tight">
                          {activeStudent.lastName} {activeStudent.firstName}
                        </h3>
                        <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-blue-100 text-blue-900 border border-blue-200">
                          {activeStudent.className}
                        </span>
                      </div>
                      <div className="text-xs font-mono font-bold text-slate-600 mt-0.5">
                        مسار: <span className="text-blue-800 font-extrabold">{activeStudent.massarCode}</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeStudent.guardianPhone && (
                      <button
                        type="button"
                        onClick={() => handleWhatsAppGuardian(activeStudent.guardianPhone, `${activeStudent.lastName} ${activeStudent.firstName}`)}
                        className="p-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-xs transition"
                        title={isFr ? 'Contacter le tuteur via WhatsApp' : 'مراسلة ولي الأمر عبر WhatsApp'}
                      >
                        <MessageCircle className="w-4 h-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowFullDossierModal(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold cursor-pointer shadow-xs transition"
                      title={isFr ? 'Afficher le dossier complet' : 'عرض الملف الفردي الشامل للتلميذ'}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{isFr ? 'Dossier' : 'الملف الشامل'}</span>
                    </button>
                  </div>
                </div>

                {/* KPI Summary Cards */}
                <div className="grid grid-cols-3 gap-2">
                  <div
                    onClick={() => setActiveTab('absence')}
                    className={`p-2 rounded border cursor-pointer transition text-center ${
                      activeTab === 'absence'
                        ? 'bg-red-50 border-red-300 ring-2 ring-red-400'
                        : 'bg-slate-50 border-slate-200 hover:bg-red-50/50'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-600 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3 text-red-600" />
                      <span>{isFr ? 'Absences' : 'الغياب'}</span>
                    </div>
                    <div className="text-base font-black text-red-700 mt-0.5 tabular-nums">
                      {totalAbsenceHours} <span className="text-xs font-semibold">س</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">
                      {activeStudent.unjustifiedHours} غير مبرر
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveTab('absence')}
                    className={`p-2 rounded border cursor-pointer transition text-center ${
                      activeTab === 'absence'
                        ? 'bg-amber-50 border-amber-300 ring-2 ring-amber-400'
                        : 'bg-slate-50 border-slate-200 hover:bg-amber-50/50'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-600 flex items-center justify-center gap-1">
                      <Clock className="w-3 h-3 text-amber-600" />
                      <span>{isFr ? 'Retards' : 'التأخرات'}</span>
                    </div>
                    <div className="text-base font-black text-amber-800 mt-0.5 tabular-nums">
                      {totalDelaysCount} <span className="text-xs font-semibold">مرة</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">
                      {studentDelays.length} مسجلة
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveTab('behavior')}
                    className={`p-2 rounded border cursor-pointer transition text-center ${
                      activeTab === 'behavior'
                        ? 'bg-blue-50 border-blue-300 ring-2 ring-blue-400'
                        : 'bg-slate-50 border-slate-200 hover:bg-blue-50/50'
                    }`}
                  >
                    <div className="text-[11px] font-bold text-slate-600 flex items-center justify-center gap-1">
                      <ShieldAlert className="w-3 h-3 text-blue-600" />
                      <span>{isFr ? 'Discipline' : 'الانضباط'}</span>
                    </div>
                    <div className="text-base font-black text-blue-900 mt-0.5 tabular-nums">
                      {studentBehaviors.length} <span className="text-xs font-semibold">مخالفة</span>
                    </div>
                    <div className="text-[10px] text-slate-500 font-medium">
                      {studentBehaviors.filter((b) => b.type === 'التزام').length > 0 ? `${studentBehaviors.filter((b) => b.type === 'التزام').length} التزام` : 'سلوك عادي'}
                    </div>
                  </div>
                </div>

                {/* Tabs Bar */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-md border border-slate-200 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setActiveTab('info')}
                    className={`flex-1 py-1.5 px-2 rounded text-center cursor-pointer transition ${
                      activeTab === 'info'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isFr ? 'Fiche Élève' : 'بطاقة التلميذ'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('absence')}
                    className={`flex-1 py-1.5 px-2 rounded text-center cursor-pointer transition flex items-center justify-center gap-1 ${
                      activeTab === 'absence'
                        ? 'bg-white text-red-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{isFr ? 'Absences & Retards' : 'الغياب والتأخرات'}</span>
                    {(totalAbsenceHours > 0 || totalDelaysCount > 0) && (
                      <span className="w-2 h-2 rounded-full bg-red-600" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setActiveTab('behavior')}
                    className={`flex-1 py-1.5 px-2 rounded text-center cursor-pointer transition flex items-center justify-center gap-1 ${
                      activeTab === 'behavior'
                        ? 'bg-white text-blue-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <span>{isFr ? 'Discipline & Conduite' : 'الانضباط والسلوك'}</span>
                    {studentBehaviors.length > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black">
                        {studentBehaviors.length}
                      </span>
                    )}
                  </button>
                </div>

                {/* TAB 1: General Info */}
                {activeTab === 'info' && (
                  <div className="space-y-3 animate-in fade-in duration-150">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="p-2 bg-slate-50 rounded border border-slate-200">
                        <span className="text-slate-500 block">{isFr ? 'Classe' : 'القسم'}</span>
                        <span className="font-bold text-slate-900">{activeStudent.className}</span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-200">
                        <span className="text-slate-500 block">{isFr ? 'Date et lieu de naissance' : 'تاريخ ومكان الازدياد'}</span>
                        <span className="font-bold tabular-nums text-slate-900">
                          {activeStudent.birthDate}
                          {activeStudent.birthPlace ? ` (${activeStudent.birthPlace})` : ''}
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-200">
                        <span className="text-slate-500 block">{isFr ? 'N° Dossier / Rayon' : 'رقم الملف والرف'}</span>
                        <span className="font-bold text-slate-900">
                          {activeStudent.fileNumber} ({activeStudent.shelfCode})
                        </span>
                      </div>
                      <div className="p-2 bg-slate-50 rounded border border-slate-200">
                        <span className="text-slate-500 block">{isFr ? 'Tuteur légal' : 'ولي الأمر'}</span>
                        <span className="font-bold text-slate-900">{activeStudent.guardianName || 'غير مسجل'}</span>
                      </div>
                    </div>

                    {/* Guardian Phone & WhatsApp Bar */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">{isFr ? 'Téléphone tuteur :' : 'هاتف ولي الأمر :'}</span>
                        {activeStudent.guardianPhone && (
                          <button
                            type="button"
                            onClick={() => handleWhatsAppGuardian(activeStudent.guardianPhone, `${activeStudent.lastName} ${activeStudent.firstName}`)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>مراسلة عبر WhatsApp</span>
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={activeStudent.guardianPhone}
                        onChange={(e) => {
                          const updated = { ...activeStudent, guardianPhone: e.target.value };
                          setActiveStudent(updated);
                          onUpdateStudent(updated);
                        }}
                        placeholder="06XXXXXXXX"
                        className="w-full px-2.5 py-1 text-xs border border-slate-300 rounded font-mono tabular-nums bg-white font-bold"
                      />
                    </div>

                    {/* Status & Institution */}
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">{isFr ? 'Statut scolaire :' : 'الحالة الدراسية :'}</span>
                        <select
                          value={activeStudent.status}
                          onChange={(e) => {
                            handleStatusChangeRequest(activeStudent, e.target.value as Student['status']);
                          }}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                        >
                          <option value="متمدرس">{isFr ? 'Inscrit' : 'متمدرس'}</option>
                          <option value="وافد">{isFr ? 'Arrivant' : 'وافد'}</option>
                          <option value="مغادر">{isFr ? 'Partant' : 'مغادر'}</option>
                        </select>
                      </div>

                      {activeStudent.status === 'متمدرس' && (
                        <div className="text-xs">
                          <span className="text-slate-500 font-semibold">{isFr ? 'Établissement actuel :' : 'المؤسسة الحالية : '}</span>
                          <span className="font-bold text-slate-800">{schoolInfo?.institution || activeStudent.originSchool || 'المؤسسة الحالية'}</span>
                        </div>
                      )}

                      {activeStudent.status === 'وافد' && (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-blue-900 block">{isFr ? "Établissement d'origine :" : 'المؤسسة الأصلية التي وفد منها :'}</span>
                          <input
                            type="text"
                            value={activeStudent.originSchool || ''}
                            onChange={(e) => {
                              const updated = { ...activeStudent, originSchool: e.target.value };
                              setActiveStudent(updated);
                              onUpdateStudent(updated);
                            }}
                            placeholder="اسم المؤسسة الأصلية..."
                            className="w-full px-2 py-1 bg-white border border-blue-300 rounded text-xs font-semibold text-blue-900"
                          />
                        </div>
                      )}

                      {activeStudent.status === 'مغادر' && (
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold text-amber-900 block">{isFr ? "Établissement d'accueil (destination) :" : 'المؤسسة المستقبلة التي غادر إليها :'}</span>
                          <input
                            type="text"
                            value={activeStudent.destinationSchool || ''}
                            onChange={(e) => {
                              const updated = { ...activeStudent, destinationSchool: e.target.value };
                              setActiveStudent(updated);
                              onUpdateStudent(updated);
                            }}
                            placeholder="اسم المؤسسة المستقبلة..."
                            className="w-full px-2 py-1 bg-white border border-amber-300 rounded text-xs font-semibold text-amber-900"
                          />
                        </div>
                      )}
                    </div>

                    {/* Scores */}
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="p-2 bg-amber-50 border border-amber-200 rounded">
                        <div className="text-[11px] text-slate-600">{isFr ? 'C.C' : 'المراقبة'}</div>
                        <div className="font-bold tabular-nums text-slate-900">{activeStudent.ccScore}</div>
                      </div>
                      <div className="p-2 bg-blue-50 border border-blue-200 rounded">
                        <div className="text-[11px] text-slate-600">{isFr ? 'Note N4' : 'نقطة N4'}</div>
                        <div className="font-bold tabular-nums text-blue-800">{activeStudent.n4Score}</div>
                      </div>
                      <div className="p-2 bg-emerald-50 border border-emerald-200 rounded">
                        <div className="text-[11px] text-slate-600">{isFr ? 'Assiduité' : 'المواظبة'}</div>
                        <div className="font-bold tabular-nums text-emerald-800">{activeStudent.conductScore}</div>
                      </div>
                    </div>

                    {/* File Transfer / Request Buttons */}
                    {activeStudent.status === 'وافد' && onQuickFileRequest && (
                      <button
                        type="button"
                        onClick={() => onQuickFileRequest(activeStudent)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs"
                      >
                        <FolderCheck className="w-4 h-4" />
                        <span>{isFr ? 'Créer une demande de dossier scolaire' : 'طلب الملف المدرسي لهذا التلميذ الوافد'}</span>
                      </button>
                    )}

                    {activeStudent.status === 'مغادر' && onQuickFileTransfer && (
                      <button
                        type="button"
                        onClick={() => onQuickFileTransfer(activeStudent)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-amber-700 hover:bg-amber-800 text-white rounded cursor-pointer shadow-xs"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>{isFr ? 'Enregistrer un envoi de dossier scolaire' : 'تسجيل إرسالية ملف لهذا التلميذ المغادر'}</span>
                      </button>
                    )}

                    {/* Edit and Delete Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t">
                      <button
                        type="button"
                        onClick={() => setShowEditModal(true)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Modifier' : 'تعديل البيانات'}</span>
                      </button>
                      {onDeleteStudent && (
                        <button
                          type="button"
                          onClick={() => setStudentToDelete(activeStudent)}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 rounded cursor-pointer"
                          title={isFr ? 'Supprimer cet élève' : 'حذف التلميذ'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Supprimer' : 'حذف'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 2: Absences & Delays */}
                {activeTab === 'absence' && (
                  <div className="space-y-3 animate-in fade-in duration-150">
                    {/* Quick Absence Increment Buttons */}
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-2">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                        <span>{isFr ? 'Saisie rapide d’absence :' : 'تسجيل وتعديل ساعات الغياب :'}</span>
                        <span className="font-black text-slate-900 tabular-nums">المجموع: {totalAbsenceHours} ساعة</span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const updated: Student = {
                              ...activeStudent,
                              unjustifiedHours: activeStudent.unjustifiedHours + 1,
                            };
                            setActiveStudent(updated);
                            onUpdateStudent(updated);
                            onNotify?.(isFr ? `+1h non justifiée ajoutée à ${updated.lastName}` : `تمت إضافة +1 س غياب غير مبرر للتلميذ(ة) ${updated.lastName}`, 'info');
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-bold bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 rounded cursor-pointer shadow-2xs"
                        >
                          <Clock className="w-3.5 h-3.5 text-red-600" />
                          <span>{isFr ? '+1h Non justifié' : '+1 س غياب غير مبرر'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            const updated: Student = {
                              ...activeStudent,
                              justifiedHours: activeStudent.justifiedHours + 1,
                            };
                            setActiveStudent(updated);
                            onUpdateStudent(updated);
                            onNotify?.(isFr ? `+1h justifiée ajoutée à ${updated.lastName}` : `تمت إضافة +1 س غياب مبرر للتلميذ(ة) ${updated.lastName}`, 'success');
                          }}
                          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded cursor-pointer shadow-2xs"
                        >
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{isFr ? '+1h Justifié' : '+1 س غياب مبرر'}</span>
                        </button>
                      </div>

                      {onQuickEntryPermission && (
                        <button
                          type="button"
                          onClick={() => onQuickEntryPermission(activeStudent)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs"
                        >
                          <FileCheck2 className="w-4 h-4" />
                          <span>{isFr ? "Délivrer un billet d'entrée" : 'إصدار ورقة السماح بالدخول لهذا التلميذ'}</span>
                        </button>
                      )}

                      {onQuickPedagogicalTracking && (
                        <button
                          type="button"
                          onClick={() => onQuickPedagogicalTracking(activeStudent)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-indigo-700 hover:bg-indigo-800 text-white rounded cursor-pointer shadow-xs"
                        >
                          <GraduationCap className="w-4 h-4" />
                          <span>{isFr ? "Ouvrir le suivi pédagogique" : 'فتح بطاقة التتبع التربوي لهذا التلميذ'}</span>
                        </button>
                      )}
                    </div>

                    {/* Monthly Absence Breakdown from Register */}
                    <div className="bg-slate-50 border border-slate-200 rounded p-2.5 space-y-2">
                      <div className="text-[11px] font-bold text-slate-700 flex items-center justify-between">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-blue-700" />
                          <span>{isFr ? 'Détail des absences mensuelles (Registre) :' : 'سجل الغياب الشهري المفصل للتلميذ :'}</span>
                        </span>
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          {isFr ? 'Synchronisé' : 'مرتبط بالسجل'}
                        </span>
                      </div>

                      {studentMonthlySummary.length === 0 ? (
                        <div className="p-3 bg-white border border-dashed border-slate-300 rounded text-center text-xs text-slate-500">
                          {isFr
                            ? 'Aucune absence enregistrée dans le registre mensuel pour cet élève.'
                            : 'لا توجد غيابات مسجلة في السجل الشهري لهذا التلميذ حتى الآن.'}
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-52 overflow-y-auto">
                          {studentMonthlySummary.map((m) => (
                            <div key={m.monthKey} className="p-2 bg-white border border-slate-200 rounded text-xs space-y-1.5 shadow-2xs">
                              <div className="flex items-center justify-between font-bold">
                                <span className="text-blue-900 font-extrabold">{m.monthLabel}</span>
                                <span className="text-slate-600 font-mono text-[11px] tabular-nums">
                                  {m.totalHalves} نصف يوم ({m.equivalentHours} س)
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-1 text-[11px] text-center">
                                <span className="p-1 bg-red-50 text-red-800 rounded font-bold">
                                  غير مبرر: {m.unjustifiedHalves}
                                </span>
                                <span className="p-1 bg-emerald-50 text-emerald-800 rounded font-bold">
                                  مبرر: {m.justifiedHalves}
                                </span>
                                <span className="p-1 bg-amber-50 text-amber-800 rounded font-bold">
                                  تأخر: {m.lateCount}
                                </span>
                              </div>
                              {m.marksDates.length > 0 && (
                                <div className="text-[10px] text-slate-600 flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                                  <span className="font-semibold text-slate-500">الأيام:</span>
                                  {m.marksDates.map((md, idx) => (
                                    <span key={idx} className="px-1.5 py-0.5 bg-slate-100 rounded text-slate-700 font-mono font-medium">
                                      {md}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Timeline of Delays & Permissions */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>سجل التأخرات وأذونات الدخول ({studentPermissions.length}):</span>
                        </span>
                      </div>

                      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                        {studentPermissions.length === 0 ? (
                          <div className="p-4 bg-slate-50 border border-dashed border-slate-300 rounded text-center text-xs text-slate-500">
                            {isFr ? 'Aucun billet d’entrée ou retard enregistré.' : 'لا توجد أذونات دخول أو تأخرات مسجلة لهذا التلميذ حتى الآن.'}
                          </div>
                        ) : (
                          studentPermissions.map((perm) => {
                            const isDelay = perm.reason?.includes('تأخر') || perm.reason?.toLowerCase().includes('retard');
                            return (
                              <div
                                key={perm.id}
                                className={`p-2.5 rounded border text-xs space-y-1 ${
                                  isDelay ? 'bg-amber-50/70 border-amber-200' : 'bg-red-50/50 border-red-200'
                                }`}
                              >
                                <div className="flex items-center justify-between font-bold">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                                    isDelay ? 'bg-amber-200 text-amber-900' : 'bg-red-200 text-red-900'
                                  }`}>
                                    {isDelay ? 'تأخر عن الحصة' : 'إذن دخول بعد غياب'}
                                  </span>
                                  <span className="font-mono text-slate-600 text-[11px] tabular-nums">
                                    {perm.date} {perm.time ? `(${perm.time})` : ''}
                                  </span>
                                </div>
                                <div className="text-slate-800 font-semibold">
                                  السبب: {perm.reason || 'غير محدد'}
                                </div>
                                {perm.note && (
                                  <div className="text-[11px] text-slate-600 italic">
                                    ملاحظة: {perm.note}
                                  </div>
                                )}
                                <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-200/60">
                                  <span>حضور ولي الأمر: {perm.guardianPresent ? 'نعم (حضر)' : 'لا (بدون ولي أمر)'}</span>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 3: Discipline & Behaviors */}
                {activeTab === 'behavior' && (
                  <div className="space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-blue-700" />
                        <span>سجل المخالفات والانضباط ({studentBehaviors.length}) :</span>
                      </div>

                      {onQuickBehaviorRecord && (
                        <button
                          type="button"
                          onClick={() => onQuickBehaviorRecord(activeStudent)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-black bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>تسجيل مخالفة</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                      {studentBehaviors.length === 0 ? (
                        <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-md text-center space-y-1">
                          <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                          <div className="font-bold text-xs text-emerald-900">سلوك سليم ومنضبط</div>
                          <div className="text-[11px] text-emerald-700">لا توجد أي مخالفات أو عقوبات مسجلة لهذا التلميذ(ة).</div>
                        </div>
                      ) : (
                        studentBehaviors.map((beh) => (
                          <div
                            key={beh.id}
                            className="p-3 bg-white border border-slate-300 rounded-md shadow-2xs space-y-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5">
                                <span className={`px-2 py-0.5 rounded text-[11px] font-black ${
                                  beh.type === 'التزام'
                                    ? 'bg-blue-100 text-blue-900 border border-blue-300'
                                    : beh.type === 'توبيخ' || beh.type === 'مجلس انضباط'
                                    ? 'bg-red-100 text-red-900 border border-red-300'
                                    : 'bg-amber-100 text-amber-900 border border-amber-300'
                                }`}>
                                  {beh.type}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 text-[10px] font-bold">
                                  {beh.category}
                                </span>
                              </div>

                              <span className="text-[11px] font-mono font-bold text-slate-500 tabular-nums">
                                {beh.date} {beh.time ? `· ${beh.time}` : ''}
                              </span>
                            </div>

                            {/* Subject & Details */}
                            <div className="text-xs text-slate-800 leading-relaxed">
                              {beh.subject && (
                                <span className="font-bold text-blue-900 ml-1.5">
                                  [حصة: {beh.subject}]
                                </span>
                              )}
                              <span>{beh.description}</span>
                            </div>

                            {beh.reportedBy && (
                              <div className="text-[11px] text-slate-500">
                                المبلّغ: <span className="font-semibold text-slate-700">{beh.reportedBy}</span>
                              </div>
                            )}

                            {/* Guardian Notification & Commitment Details */}
                            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div>
                                {beh.guardianNotified ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>تم إخبار ولي الأمر ({beh.notificationMethod || 'WhatsApp'})</span>
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
                                    <AlertCircle className="w-3.5 h-3.5" />
                                    <span>لم يتم إخبار ولي الأمر</span>
                                  </span>
                                )}
                              </div>

                              {activeStudent.guardianPhone && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const msg = `السلام عليكم ورحمة الله،\nمن إدارة ${schoolInfo?.institution || 'المؤسسة التعليمية'} (الحراسة العامة).\nنحيطكم علماً بخصوص التلميذ(ة): ${activeStudent.lastName} ${activeStudent.firstName} (القسم: ${activeStudent.className})، أنه تم تسجيل الملاحظة التالية: [${beh.category}] بتاريخ ${beh.date} ${beh.subject ? `(حصة: ${beh.subject})` : ''}.\nالتفاصيل: ${beh.description}`;
                                    handleWhatsAppGuardian(activeStudent.guardianPhone, `${activeStudent.lastName} ${activeStudent.firstName}`, msg);
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 font-bold cursor-pointer"
                                >
                                  <MessageCircle className="w-3 h-3 text-emerald-600" />
                                  <span>واتساب الولي</span>
                                </button>
                              )}
                            </div>

                            {/* Commitment status if type is التزام */}
                            {beh.type === 'التزام' && (
                              <div className="bg-blue-50 border border-blue-200 rounded p-2 text-[11px] flex flex-wrap items-center justify-between gap-2">
                                <div className="space-y-0.5">
                                  <div className="text-blue-900 font-bold">
                                    الموقع: <span className="font-extrabold text-blue-950">{beh.commitmentSigner || 'ولي الأمر والتلميذ'}</span>
                                  </div>
                                  <div className="text-slate-600">
                                    الحالة: <span className={`font-black ${beh.commitmentStatus === 'تم التوقيع والإرجاع' ? 'text-emerald-700' : 'text-amber-700'}`}>
                                      {beh.commitmentStatus || 'في انتظار التوقيع'}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-500 text-sm">
                <Search className="w-10 h-10 mb-2 text-slate-400" />
                <p className="font-bold text-slate-700">لم يتم اختيار أي تلميذ</p>
                <p className="text-xs text-slate-500 mt-1">
                  {isFr
                    ? 'Cliquez sur un élève dans le tableau pour afficher sa fiche complète (Informations, Absences, Retards, Discipline).'
                    : 'اضغط على أي تلميذ في الجدول لعرض ملفه الشامل: الغياب، التأخرات، والانضباط والسلوك.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full Student Dossier Modal */}
      {showFullDossierModal && activeStudent && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/75 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 rounded-lg shadow-2xl border border-slate-700 w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 shrink-0">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                <div>
                  <h3 className="font-black text-sm sm:text-base leading-tight">
                    الملف الفردي الشامل للتلميذ(ة): {activeStudent.lastName} {activeStudent.firstName}
                  </h3>
                  <p className="text-xs text-slate-400">
                    القسم: {activeStudent.className} · مسار: {activeStudent.massarCode}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (dossierPrintRef.current) {
                      triggerDirectBrowserPrint(false, dossierPrintRef.current.innerHTML);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-black bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer shadow-sm transition"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة البطاقة الفردية</span>
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    if (dossierPrintRef.current) {
                      await exportElementToPdf(
                        dossierPrintRef.current,
                        `بطاقة_التلميذ_${activeStudent.lastName}_${activeStudent.firstName}`
                      );
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded cursor-pointer transition"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowFullDossierModal(false)}
                  className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                  title="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-800/80 flex justify-center">
              <div
                ref={dossierPrintRef}
                className="bg-white text-slate-900 p-6 sm:p-8 shadow-xl border border-slate-300 w-full max-w-[210mm] min-h-[297mm] flex flex-col justify-between"
                style={{ boxSizing: 'border-box', fontFamily: "'Segoe UI', Tahoma, Arial, sans-serif" }}
              >
                <div>
                  {/* Moroccan Header */}
                  <div style={{ borderBottom: '2.5px double #1e293b', paddingBottom: '10px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div style={{ flex: 1, textAlign: 'right', fontSize: '11px', lineHeight: '1.4', fontWeight: 700, color: '#0f172a' }}>
                        <div style={{ fontSize: '13px', fontWeight: 900, color: '#0f172a' }}>المملكة المغربية</div>
                        <div style={{ fontSize: '10px', fontWeight: 800, color: '#1e293b' }}>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                        <div style={{ color: '#475569', fontSize: '10px', marginTop: '2px' }}>
                          الأكاديمية: <span style={{ fontWeight: 800, color: '#0f172a' }}>{schoolInfo?.academy || 'درعة - تافيلالت'}</span>
                        </div>
                        <div style={{ color: '#475569', fontSize: '10px' }}>
                          المديرية الإقليمية: <span style={{ fontWeight: 800, color: '#0f172a' }}>{schoolInfo?.directorate || ''}</span>
                        </div>
                        <div style={{ color: '#a4463f', fontWeight: 900, fontSize: '12px', marginTop: '2px' }}>
                          {schoolInfo?.institution || 'مؤسسة تعليمية'}
                        </div>
                      </div>

                      <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                        <img
                          src={schoolInfo?.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
                          alt="شعار المملكة"
                          style={{ height: '48px', width: 'auto', objectFit: 'contain', marginBottom: '4px' }}
                        />
                        <div style={{ background: '#f8fafc', border: '1.5px solid #0f172a', padding: '4px 16px', borderRadius: '6px' }}>
                          <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 900, color: '#0f172a' }}>
                            البطاقة الفردية الشاملة للتلميذ(ة)
                          </h2>
                        </div>
                        <div style={{ fontSize: '10px', fontWeight: 700, color: '#a4463f', marginTop: '3px' }}>
                          السنة الدراسية: {schoolInfo?.academicYear || '2026/2027'}
                        </div>
                      </div>

                      <div style={{ flex: 1, textAlign: 'left', fontSize: '10px', lineHeight: '1.4', color: '#1e3a8a', fontWeight: 700 }}>
                        <div style={{ fontSize: '10px', fontWeight: 800 }}>ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ</div>
                        <div style={{ color: '#475569', marginTop: '8px', fontSize: '10px' }}>
                          الحراسة العامة للخارجية
                        </div>
                        <div style={{ color: '#0f172a', fontWeight: 800, fontSize: '10px', marginTop: '2px' }}>
                          تاريخ الطباعة: {new Date().toLocaleDateString('fr-CA')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Student Identity Card Box */}
                  <div style={{ backgroundColor: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '8px', padding: '12px 16px', marginBottom: '16px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', fontSize: '12px' }}>
                      <div><strong>الاسم الكامل:</strong> {activeStudent.lastName} {activeStudent.firstName}</div>
                      <div><strong>القسم:</strong> {activeStudent.className}</div>
                      <div><strong>رقم مسار:</strong> <code style={{ color: '#1e3a8a', fontWeight: 800 }}>{activeStudent.massarCode}</code></div>
                      <div><strong>تاريخ الازدياد:</strong> {activeStudent.birthDate} ({activeStudent.birthPlace || 'غير محدد'})</div>
                      <div><strong>الحالة:</strong> {activeStudent.status}</div>
                      <div><strong>رقم الملف والرف:</strong> {activeStudent.fileNumber} ({activeStudent.shelfCode})</div>
                      <div><strong>ولي الأمر:</strong> {activeStudent.guardianName || 'غير مسجل'}</div>
                      <div><strong>هاتف الولي:</strong> {activeStudent.guardianPhone || '-'}</div>
                      <div><strong>المؤسسة:</strong> {schoolInfo?.institution || activeStudent.originSchool || 'المؤسسة الحالية'}</div>
                    </div>
                  </div>

                  {/* Section 1: Absence & Tardiness Summary */}
                  <div style={{ marginBottom: '16px' }}>
                    <h3 style={{ fontSize: '13px', fontWeight: 900, color: '#0f172a', borderBottom: '2px solid #e2e8f0', paddingBottom: '4px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>1. سجل المواظبة والغياب والتأخرات</span>
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px', marginBottom: '10px' }}>
                      <div style={{ padding: '8px', background: '#fee2e2', borderRadius: '6px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: '#991b1b', fontWeight: 'bold' }}>غياب غير مبرر</div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#7f1d1d' }}>{activeStudent.unjustifiedHours} س</div>
                      </div>
                      <div style={{ padding: '8px', background: '#dcfce7', borderRadius: '6px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: '#166534', fontWeight: 'bold' }}>غياب مبرر</div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#14532d' }}>{activeStudent.justifiedHours} س</div>
                      </div>
                      <div style={{ padding: '8px', background: '#fef3c7', borderRadius: '6px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: '#92400e', fontWeight: 'bold' }}>إجمالي التأخرات</div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#78350f' }}>{totalDelaysCount} مرة</div>
                      </div>
                      <div style={{ padding: '8px', background: '#e0e7ff', borderRadius: '6px', textAlign: 'center' }}>
                        <div style={{ fontSize: '11px', color: '#3730a3', fontWeight: 'bold' }}>نقطة المواظبة</div>
                        <div style={{ fontSize: '16px', fontWeight: 900, color: '#312e81' }}>{activeStudent.conductScore}/20</div>
                      </div>
                    </div>

                    {/* Monthly Absence Breakdown Table (from Monthly Register) */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ fontSize: '11px', fontWeight: 800, color: '#334155', marginBottom: '4px' }}>
                        تفصيل الغياب والتأخرات حسب الشهور الدراسية (من السجل الشهري الرسمي):
                      </div>
                      {studentMonthlySummary.length === 0 ? (
                        <div style={{ padding: '6px 10px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '4px', fontSize: '11px', color: '#64748b', textAlign: 'center' }}>
                          سجل المواظبة سليم: لم يسجل أي غياب في السجل الشهري خلال هذا الموسم الدراسي.
                        </div>
                      ) : (
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '10.5px', textAlign: 'center', marginBottom: '8px' }}>
                          <thead>
                            <tr style={{ background: '#f1f5f9', borderBottom: '1.5px solid #cbd5e1' }}>
                              <th style={{ padding: '4px 6px', textAlign: 'right' }}>الشهر الدراسي</th>
                              <th style={{ padding: '4px 6px' }}>أنصاف أيام غير مبررة</th>
                              <th style={{ padding: '4px 6px' }}>أنصاف أيام مبررة</th>
                              <th style={{ padding: '4px 6px' }}>التأخرات</th>
                              <th style={{ padding: '4px 6px' }}>مجموع الساعات</th>
                              <th style={{ padding: '4px 6px', textAlign: 'right' }}>الأيام المسجلة</th>
                            </tr>
                          </thead>
                          <tbody>
                            {studentMonthlySummary.map((m) => (
                              <tr key={m.monthKey} style={{ borderBottom: '1px solid #f1f5f9' }}>
                                <td style={{ padding: '4px 6px', fontWeight: 'bold', textAlign: 'right', color: '#1e3a8a' }}>{m.monthLabel}</td>
                                <td style={{ padding: '4px 6px', color: '#991b1b', fontWeight: 'bold' }}>{m.unjustifiedHalves}</td>
                                <td style={{ padding: '4px 6px', color: '#166534', fontWeight: 'bold' }}>{m.justifiedHalves}</td>
                                <td style={{ padding: '4px 6px', color: '#92400e', fontWeight: 'bold' }}>{m.lateCount}</td>
                                <td style={{ padding: '4px 6px', fontWeight: 'bold' }}>{m.equivalentHours} س</td>
                                <td style={{ padding: '4px 6px', fontSize: '10px', color: '#475569', textAlign: 'right' }}>
                                  {m.marksDates.join(' ، ') || '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    {/* Table of Permits / Delays */}
                    {studentPermissions.length > 0 && (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'right' }}>
                        <thead>
                          <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                            <th style={{ padding: '4px 8px' }}>التاريخ</th>
                            <th style={{ padding: '4px 8px' }}>التوقيت</th>
                            <th style={{ padding: '4px 8px' }}>النوع / السبب</th>
                            <th style={{ padding: '4px 8px' }}>حضور الولي</th>
                            <th style={{ padding: '4px 8px' }}>ملاحظات</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentPermissions.map((perm) => (
                            <tr key={perm.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '4px 8px', fontFamily: 'monospace' }}>{perm.date}</td>
                              <td style={{ padding: '4px 8px' }}>{perm.time || '-'}</td>
                              <td style={{ padding: '4px 8px', fontWeight: 'bold' }}>{perm.reason}</td>
                              <td style={{ padding: '4px 8px' }}>{perm.guardianPresent ? 'نعم' : 'لا'}</td>
                              <td style={{ padding: '4px 8px', color: '#64748b' }}>{perm.note || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Section 2: Behavior & Conduct Summary */}
                  <div>
                    <h3 style={{ fontSize: '13px', fontWeight: 900, color: '#0f172a', borderBottom: '2px solid #e2e8f0', paddingBottom: '4px', marginBottom: '8px' }}>
                      2. سجل السلوك والانضباط المدرسي ({studentBehaviors.length} مخالفة مسجلة)
                    </h3>
                    {studentBehaviors.length === 0 ? (
                      <div style={{ padding: '10px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '6px', color: '#166534', fontSize: '12px', fontWeight: 'bold', textAlign: 'center' }}>
                        التلميذ(ة) يتمتع بسلوك تربوي حسن، ولم تسجل في حقه أي مخالفة أو عقوبة تأديبية.
                      </div>
                    ) : (
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px', textAlign: 'right' }}>
                        <thead>
                          <tr style={{ background: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                            <th style={{ padding: '4px 8px' }}>التاريخ</th>
                            <th style={{ padding: '4px 8px' }}>المادة</th>
                            <th style={{ padding: '4px 8px' }}>نوع الإجراء</th>
                            <th style={{ padding: '4px 8px' }}>تصنيف المخالفة</th>
                            <th style={{ padding: '4px 8px' }}>تفاصيل الواقعة</th>
                            <th style={{ padding: '4px 8px' }}>إخبار الولي / الالتزام</th>
                          </tr>
                        </thead>
                        <tbody>
                          {studentBehaviors.map((b) => (
                            <tr key={b.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                              <td style={{ padding: '4px 8px', fontFamily: 'monospace' }}>{b.date}</td>
                              <td style={{ padding: '4px 8px' }}>{b.subject || '-'}</td>
                              <td style={{ padding: '4px 8px', fontWeight: 'bold' }}>{b.type}</td>
                              <td style={{ padding: '4px 8px' }}>{b.category}</td>
                              <td style={{ padding: '4px 8px' }}>{b.description}</td>
                              <td style={{ padding: '4px 8px', fontSize: '10px' }}>
                                {b.type === 'التزام'
                                  ? `${b.commitmentSigner || 'التزام'} (${b.commitmentStatus || 'في انتظار التوقيع'})`
                                  : b.guardianNotified
                                  ? `تم الإخبار (${b.notificationMethod || 'WhatsApp'})`
                                  : 'لم يتم الإخبار'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {/* Signatures Footer */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '30px', paddingTop: '15px', borderTop: '1px dashed #cbd5e1' }}>
                  <div style={{ textAlign: 'center', width: '45%' }}>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '50px', color: '#0f172a' }}>
                      توقيع ولي الأمر
                    </div>
                    <div style={{ borderTop: '1px dashed #94a3b8', fontSize: '10px', color: '#64748b', paddingTop: '4px' }}>
                      التاريخ والتوقيع
                    </div>
                  </div>

                  <div style={{ textAlign: 'center', width: '45%' }}>
                    <div style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '50px', color: '#0f172a' }}>
                      عن إدارة المؤسسة / الحراسة العامة للخارجية
                    </div>
                    <div style={{ borderTop: '1px dashed #94a3b8', fontSize: '10px', color: '#64748b', paddingTop: '4px' }}>
                      الخاتم والتوقيع
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Student Modal */}
      {showAddModal && (
        <StudentFormModal
          classes={classes}
          currentInstitution={schoolInfo?.institution}
          isFr={isFr}
          onSave={(newStudent) => {
            onAddStudent?.(newStudent);
            setShowAddModal(false);
            setActiveStudent(newStudent);
          }}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {/* Edit Student Modal */}
      {showEditModal && activeStudent && (
        <StudentFormModal
          initial={activeStudent}
          classes={classes}
          currentInstitution={schoolInfo?.institution}
          isFr={isFr}
          onSave={(updated) => {
            onUpdateStudent(updated);
            setActiveStudent(updated);
            setShowEditModal(false);
            onNotify?.(isFr ? 'Fiche élève mise à jour' : 'تم تحديث بيانات التلميذ بنجاح');
          }}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {/* Status Prompt Modal for Arriving/Departing School Name */}
      {statusPromptStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-md w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-800">
              <Building2 className={`w-5 h-5 ${statusPromptStudent.targetStatus === 'وافد' ? 'text-blue-600' : 'text-amber-600'}`} />
              <span>
                {statusPromptStudent.targetStatus === 'وافد'
                  ? (isFr ? "Changement vers Arrivant : Établissement d'origine" : 'تغيير الحالة إلى وافد: إدخال المؤسسة الأصلية')
                  : (isFr ? "Changement vers Partant : Établissement d'accueil" : 'تغيير الحالة إلى مغادر: إدخال المؤسسة المستقبلة')}
              </span>
            </div>
            <p className="text-xs text-slate-600">
              {statusPromptStudent.targetStatus === 'وافد'
                ? (isFr
                    ? `Veuillez renseigner le nom de l'établissement d'origine d'où provient l'élève ${statusPromptStudent.student.lastName} ${statusPromptStudent.student.firstName} :`
                    : `يرجى إدخال المؤسسة الأصلية التي وفد منها التلميذ(ة) ${statusPromptStudent.student.lastName} ${statusPromptStudent.student.firstName}:`)
                : (isFr
                    ? `Veuillez renseigner le nom de l'établissement d'accueil vers lequel est transféré l'élève ${statusPromptStudent.student.lastName} ${statusPromptStudent.student.firstName} (obligatoire) :`
                    : `يرجى إدخال اسم المؤسسة المستقبلة التي انتقل إليها التلميذ(ة) ${statusPromptStudent.student.lastName} ${statusPromptStudent.student.firstName} (إلزامي):`)}
            </p>
            <div>
              <input
                autoFocus
                type="text"
                value={statusPromptSchoolName}
                onChange={(e) => {
                  setStatusPromptSchoolName(e.target.value);
                  if (statusPromptError) setStatusPromptError('');
                }}
                placeholder={
                  statusPromptStudent.targetStatus === 'وافد'
                    ? (isFr ? "Nom de l'établissement d'origine..." : 'مثال: ثانوية ابن الهيثم التأهيلية')
                    : (isFr ? "Nom de l'établissement d'accueil..." : 'مثال: ثانوية المسيرة الخضراء التأهيلية')
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded focus:border-blue-600 focus:outline-none font-medium"
              />
              {statusPromptError && (
                <div className="text-xs text-red-600 mt-1 font-semibold">{statusPromptError}</div>
              )}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => {
                  setStatusPromptStudent(null);
                  setStatusPromptSchoolName('');
                  setStatusPromptError('');
                }}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 border rounded cursor-pointer"
              >
                {isFr ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const trimmed = statusPromptSchoolName.trim();
                  if (!trimmed) {
                    setStatusPromptError(
                      isFr
                        ? 'Le nom de l’établissement est obligatoire.'
                        : 'يرجى كتابة اسم المؤسسة قبل المتابعة.'
                    );
                    return;
                  }
                  const updated: Student = {
                    ...statusPromptStudent.student,
                    status: statusPromptStudent.targetStatus,
                    originSchool:
                      statusPromptStudent.targetStatus === 'وافد'
                        ? trimmed
                        : statusPromptStudent.student.originSchool,
                    destinationSchool:
                      statusPromptStudent.targetStatus === 'مغادر'
                        ? trimmed
                        : statusPromptStudent.student.destinationSchool,
                  };
                  onUpdateStudent(updated);
                  if (activeStudent?.id === updated.id) {
                    setActiveStudent(updated);
                  }
                  onNotify?.(
                    isFr
                      ? `Statut mis à jour pour ${updated.lastName} ${updated.firstName}`
                      : statusPromptStudent.targetStatus === 'وافد'
                      ? `تم تغيير حالة ${updated.lastName} ${updated.firstName} إلى وافد من «${trimmed}»`
                      : `تم تسجيل مغادرة ${updated.lastName} ${updated.firstName} إلى «${trimmed}»`,
                    'success'
                  );
                  setStatusPromptStudent(null);
                  setStatusPromptSchoolName('');
                  setStatusPromptError('');
                }}
                className={`px-4 py-1.5 text-xs font-bold text-white rounded cursor-pointer shadow-sm ${
                  statusPromptStudent.targetStatus === 'وافد'
                    ? 'bg-blue-700 hover:bg-blue-800'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {isFr ? 'Confirmer' : 'تأكيد الحفظ'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {studentToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-sm w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center gap-2 text-red-600 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>{isFr ? 'Confirmer la suppression' : 'تأكيد حذف التلميذ'}</span>
            </div>
            <p className="text-sm text-slate-700">
              {isFr
                ? `Êtes-vous sûr de vouloir supprimer définitivement l'élève ${studentToDelete.lastName} ${studentToDelete.firstName} ?`
                : `هل أنت متأكد من رغبتك في حذف التلميذ(ة) ${studentToDelete.lastName} ${studentToDelete.firstName} (${studentToDelete.massarCode}) نهائياً؟`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 border rounded cursor-pointer"
              >
                {isFr ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent?.(studentToDelete.id);
                  if (activeStudent?.id === studentToDelete.id) {
                    setActiveStudent(null);
                  }
                  setStudentToDelete(null);
                }}
                className="px-3 py-1.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
              >
                {isFr ? 'Supprimer' : 'نعم، حذف'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-lg p-5 max-w-md w-full border border-red-200 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-red-100 text-red-700 rounded-full shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-base text-slate-900">
                  {isFr ? 'Confirmation de suppression groupée' : 'تأكيد الحذف الجماعي للتلاميذ'}
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isFr
                    ? `Êtes-vous sûr de vouloir supprimer définitivement ${selectedIds.length} élève(s) sélectionné(s) de la base de données ? Cette action est irréversible.`
                    : `هل أنت متأكد من رغبتك في حذف ${selectedIds.length} تلميذ(ة) محدد(ة) نهائياً من قاعدة البيانات؟ لا يمكن التراجع عن هذه العملية.`}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t">
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
              >
                {isFr ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteStudents) {
                    onDeleteStudents(selectedIds);
                  } else if (onDeleteStudent) {
                    selectedIds.forEach((id) => onDeleteStudent(id));
                  }
                  if (activeStudent && selectedIds.includes(activeStudent.id)) {
                    setActiveStudent(null);
                  }
                  onNotify?.(
                    isFr
                      ? `${selectedIds.length} élève(s) supprimé(s) avec succès`
                      : `تم حذف ${selectedIds.length} تلميذ(ة) بنجاح`,
                    'info'
                  );
                  setSelectedIds([]);
                  setShowBulkDeleteConfirm(false);
                }}
                className="px-4 py-2 text-xs font-bold bg-red-700 hover:bg-red-800 text-white rounded cursor-pointer shadow-sm"
              >
                {isFr ? 'Oui, supprimer définitivement' : 'نعم، حذف نهائي'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModuleModal>
  );
};

/* 2. ترتيب ملفات التلاميذ */
export const FileSortingModule: React.FC<{
  students: Student[];
  onBulkUpdate: (updated: Student[]) => void;
  onClose: () => void;
}> = ({ students, onBulkUpdate, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');
  const [sortBy, setSortBy] = useState<'alpha' | 'massar' | 'file'>('alpha');
  const [onlyMissing, setOnlyMissing] = useState(false);

  const classStudents = useMemo(() => {
    let list = students.filter((s) => !selectedClass || s.className === selectedClass);
    if (onlyMissing) list = list.filter((s) => s.missingDocs.length > 0);

    return [...list].sort((a, b) => {
      if (sortBy === 'alpha') {
        return `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'ar');
      }
      if (sortBy === 'massar') return a.massarCode.localeCompare(b.massarCode);
      return a.fileNumber.localeCompare(b.fileNumber, undefined, { numeric: true });
    });
  }, [students, selectedClass, sortBy, onlyMissing]);

  const handleAutoNumberClass = () => {
    const classIndex = Math.max(0, classes.indexOf(selectedClass)) + 1;
    const sorted = [...students]
      .filter((s) => s.className === selectedClass)
      .sort((a, b) => `${a.lastName} ${a.firstName}`.localeCompare(`${b.lastName} ${b.firstName}`, 'ar'));

    const map = new Map<string, { fileNumber: string; shelfCode: string }>();
    sorted.forEach((s, i) => {
      map.set(s.id, {
        fileNumber: `${classIndex}-${String(i + 1).padStart(2, '0')}`,
        shelfCode: `خزانة ${Math.floor((classIndex - 1) / 6) + 1} - رف ${((classIndex - 1) % 6) + 1}`,
      });
    });

    onBulkUpdate(
      students.map((s) => {
        const next = map.get(s.id);
        return next ? { ...s, ...next } : s;
      })
    );
  };

  const toggleDocComplete = (student: Student) => {
    onBulkUpdate(
      students.map((s) => (s.id === student.id ? { ...s, missingDocs: [] } : s))
    );
  };

  return (
    <ModuleModal
      title={t('fileSorting')}
      subtitle={
        language === 'fr'
          ? 'Indexation et classement des dossiers scolaires'
          : 'فهرسة الملفات الورقية في الخزانات والأرفف ورصد الوثائق الناقصة'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 border border-slate-300 rounded-md">
          <div className="flex flex-wrap items-center gap-3">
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

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'alpha' | 'massar' | 'file')}
              className="px-3 py-2 text-sm border border-slate-300 rounded bg-white"
            >
              <option value="alpha">{isFr ? 'Ordre alphabétique (Nom & Prénom)' : 'ترتيب أبجدي (النسب والاسم)'}</option>
              <option value="massar">{isFr ? 'Par code Massar' : 'ترتيب برقم مسار'}</option>
              <option value="file">{isFr ? 'Par numéro de dossier' : 'ترتيب برقم الملف'}</option>
            </select>

            <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyMissing}
                onChange={(e) => setOnlyMissing(e.target.checked)}
              />
              <span>{isFr ? 'Afficher uniquement les dossiers incomplets' : 'إظهار الملفات الناقصة فقط'}</span>
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoNumberClass}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
            >
              <FolderCheck className="w-4 h-4" />
              <span>{isFr ? 'Renuméroter par ordre alphabétique' : 'إعادة الترقيم الأبجدي للقسم'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  classStudents.map((s, idx) => ({
                    'الرقم الترتيبي': idx + 1,
                    'رقم الملف': s.fileNumber,
                    'مكان الحفظ': s.shelfCode,
                    'رقم مسار': s.massarCode,
                    'النسب والاسم': `${s.lastName} ${s.firstName}`,
                    'الوثائق الناقصة': s.missingDocs.join('، ') || 'ملف مكتمل',
                  })),
                  'ترتيب_الملفات',
                  `ترتيب_ملفات_${selectedClass}.xlsx`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded-md overflow-hidden">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-100 border-b border-slate-300">
              <tr>
                <th className="p-2.5">{isFr ? 'N°' : 'ر.ت'}</th>
                <th className="p-2.5">{isFr ? 'N° Dossier' : 'رقم الملف'}</th>
                <th className="p-2.5">{isFr ? 'Armoire / Rayon' : 'الخزانة / الرف'}</th>
                <th className="p-2.5">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2.5">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                <th className="p-2.5">{isFr ? 'État des pièces' : 'حالة الوثائق'}</th>
                <th className="p-2.5 no-print">{isFr ? 'Action' : 'إجراء'}</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((s, i) => (
                <tr key={s.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2.5 tabular-nums">{i + 1}</td>
                  <td className="p-2.5 font-bold tabular-nums text-blue-900">{s.fileNumber}</td>
                  <td className="p-2.5 text-slate-700">{s.shelfCode}</td>
                  <td className="p-2.5 font-mono tabular-nums">{s.massarCode}</td>
                  <td className="p-2.5 font-bold">
                    {s.lastName} {s.firstName}
                  </td>
                  <td className="p-2.5">
                    {s.missingDocs.length === 0 ? (
                      <span className="text-emerald-700 font-semibold">{isFr ? 'Complet' : 'مكتمل'}</span>
                    ) : (
                      <span className="text-red-700 font-semibold">
                        {isFr ? `Manque: ${s.missingDocs.join(', ')}` : `ينقص: ${s.missingDocs.join('، ')}`}
                      </span>
                    )}
                  </td>
                  <td className="p-2.5 no-print">
                    {s.missingDocs.length > 0 && (
                      <button
                        type="button"
                        onClick={() => toggleDocComplete(s)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 rounded hover:bg-emerald-100 cursor-pointer"
                      >
                        <CheckSquare className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Valider' : 'اكتمال'}</span>
                      </button>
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

/* 9. طباعة كود مسار للتلاميذ */
export const MassarCodesPrintModule: React.FC<{
  students: Student[];
  schoolInfo: SchoolInfo;
  onClose: () => void;
}> = ({ students, schoolInfo, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClass && s.className !== selectedClass) return false;
      if (!q) return true;
      return `${s.lastName} ${s.firstName} ${s.massarCode}`.toLowerCase().includes(q);
    });
  }, [students, selectedClass, searchTerm]);

  return (
    <ModuleModal
      title={t('massarCodesPrint')}
      subtitle={
        language === 'fr'
          ? "Impression des codes Massar et mots de passe pour l'espace Moutamadris"
          : 'إصدار وطباعة بطاقات القن السري ورقم مسار لفضاء المتمدرس'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 border border-slate-300 rounded-md">
          <div className="flex flex-wrap items-center gap-3">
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
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isFr ? 'Recherche par nom d\'élève...' : 'بحث باسم التلميذ...'}
              className="px-3 py-2 text-sm border border-slate-300 rounded"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                viewMode === 'cards' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700'
              }`}
            >{isFr ? 'Cartes individuelles' : 'بطاقات فردية للقص'}</button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                viewMode === 'table' ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-700'
              }`}
            >{isFr ? 'Liste de classe' : 'لائحة القسم'}</button>
            <button
              type="button"
              onClick={() =>
                printDocument({
                  title: `كود_مسار_${selectedClass}`,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-400 text-slate-950 border border-slate-900 rounded cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Imprimer' : 'طباعة الآن'}</span>
            </button>
          </div>
        </div>

        {viewMode === 'cards' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((s, idx) => (
              <div
                key={s.id}
                className="bg-white border-2 border-dashed border-slate-400 rounded-md p-3.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-1">
                  <span className="font-bold text-slate-700">{schoolInfo.institution}</span>
                  <span className="tabular-nums text-slate-500">#{idx + 1}</span>
                </div>
                <div className="text-sm font-extrabold text-slate-900">
                  {s.lastName} {s.firstName}
                </div>
                <div className="text-slate-600">{isFr ? 'Classe: ' : 'القسم: '}{s.className}</div>
                <div className="pt-1 flex items-center justify-between bg-sky-50 px-2.5 py-1.5 rounded border border-sky-200">
                  <span className="font-semibold text-sky-900">{isFr ? 'Code Massar:' : 'كود مسار:'}</span>
                  <span className="font-mono font-extrabold text-sm text-blue-800" dir="ltr">
                    {s.massarCode}@taalim.ma
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-300 rounded-md overflow-hidden">
            <table className="w-full text-sm text-right">
              <thead className="bg-slate-100 border-b">
                <tr>
                  <th className="p-2.5">{isFr ? 'N°' : 'ر.ت'}</th>
                  <th className="p-2.5">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                  <th className="p-2.5">{isFr ? 'Classe' : 'القسم'}</th>
                  <th className="p-2.5">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                  <th className="p-2.5">{isFr ? 'Compte Moutamadris' : 'حساب متمدرس'}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s, idx) => (
                  <tr key={s.id} className="border-b">
                    <td className="p-2.5 tabular-nums">{idx + 1}</td>
                    <td className="p-2.5 font-bold">
                      {s.lastName} {s.firstName}
                    </td>
                    <td className="p-2.5">{s.className}</td>
                    <td className="p-2.5 font-mono tabular-nums">{s.massarCode}</td>
                    <td className="p-2.5 font-mono text-blue-800" dir="ltr">
                      {s.massarCode}@taalim.ma
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
