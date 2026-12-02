import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  ClipboardList,
  Download,
  Edit3,
  FileCheck2,
  FileSpreadsheet,
  History,
  Lock,
  PhoneCall,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  SchoolInfo,
  StaffAbsenceRecord,
  StaffAbsenceType,
  StaffCategory,
  StaffMember,
} from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { downloadPrintableDocument, printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface StaffAbsenceModalProps {
  staff: StaffMember[];
  absences: StaffAbsenceRecord[];
  schoolInfo: SchoolInfo;
  currentUserLabel?: string;
  onAddStaff: (member: StaffMember) => void;
  onAddAbsence: (record: StaffAbsenceRecord) => void;
  onUpdateAbsence: (record: StaffAbsenceRecord) => void;
  onDeleteAbsence: (id: string) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

const STAFF_CATEGORIES: StaffCategory[] = ['أستاذ', 'إداري', 'سائق', 'مساعدة', 'عون خدمة'];

function getNowTimestamp(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 5);
  return `${date} ${time}`;
}

type QuickFilter = 'all' | 'pending-sign' | 'phone-unexcused' | 'not-resumed';
type ActiveDialog = null | 'permission' | 'other-absence' | 'add-staff';

export const StaffAbsenceModule: React.FC<StaffAbsenceModalProps> = ({
  staff,
  absences,
  schoolInfo,
  currentUserLabel,
  onAddStaff,
  onAddAbsence,
  onUpdateAbsence,
  onDeleteAbsence,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const formatStaffCategory = (cat: string) => {
    if (!isFr) return cat;
    switch (cat) {
      case 'أستاذ': return 'Enseignant';
      case 'إداري': return 'Administrateur';
      case 'سائق': return 'Chauffeur';
      case 'مساعدة': return 'Assistante';
      case 'عون خدمة': return 'Agent de service';
      case 'الكل': return 'Toutes';
      default: return cat;
    }
  };

  const formatAbsenceType = (type: string) => {
    if (!isFr) return type;
    switch (type) {
      case 'إذن بالغياب': return "Autorisation d'absence";
      case 'إخبار هاتفي': return 'Avis téléphonique';
      case 'غياب بدون إذن': return 'Absence non autorisée';
      case 'رخصة مرضية': return 'Congé de maladie';
      case 'مأمورية':
      case 'مأمورية / تكوين': return 'Mission / Formation';
      default: return type;
    }
  };

  const formatStaffStatus = (status: string) => {
    if (!isFr) return status;
    switch (status) {
      case 'التحق بعمله': return 'A repris son service';
      case 'متغيب حالياً': return 'Actuellement absent';
      case 'في انتظار التبرير': return 'En attente justificatif';
      case 'لم يلتحق بعد': return 'Pas encore repris';
      default: return status;
    }
  };
  // Focused dialogs instead of cluttered permanent panels
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [previewRecord, setPreviewRecord] = useState<StaffAbsenceRecord | null>(null);
  const [careerStaffId, setCareerStaffId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const previewDocRef = useRef<HTMLDivElement>(null);
  const careerDocRef = useRef<HTMLDivElement>(null);

  // Clean register filters
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('الكل');
  const [searchTerm, setSearchTerm] = useState('');

  // Staff selection inside modal forms
  const [staffSelectCategory, setStaffSelectCategory] = useState<'الكل' | StaffCategory>('الكل');
  const [selectedStaffId, setSelectedStaffId] = useState(staff[0]?.id ?? '');

  // Permission / Other Absence Form State
  const [absenceType, setAbsenceType] = useState<StaffAbsenceType>('إخبار هاتفي');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedReturnDate, setExpectedReturnDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [phoneCallTime, setPhoneCallTime] = useState('08:15');
  const [daysCount, setDaysCount] = useState(1);
  const [reason, setReason] = useState('');

  // Quick Add New Staff Member
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffCategory, setNewStaffCategory] = useState<StaffCategory>('أستاذ');
  const [newStaffPpr, setNewStaffPpr] = useState('');
  const [newStaffSubject, setNewStaffSubject] = useState('');

  // Inline edits directly in the register table
  const [editingReasonId, setEditingReasonId] = useState<string | null>(null);
  const [reasonDrafts, setReasonDrafts] = useState<Record<string, string>>({});
  const [editingResumptionId, setEditingResumptionId] = useState<string | null>(null);
  const [resumptionDrafts, setResumptionDrafts] = useState<Record<string, string>>({});

  const filteredStaffForSelect = useMemo(
    () =>
      staffSelectCategory === 'الكل'
        ? staff
        : staff.filter((s) => s.category === staffSelectCategory),
    [staff, staffSelectCategory]
  );

  const handleSelectStaffCategory = (cat: 'الكل' | StaffCategory) => {
    setStaffSelectCategory(cat);
    const matches = cat === 'الكل' ? staff : staff.filter((s) => s.category === cat);
    if (matches.length > 0 && !matches.some((m) => m.id === selectedStaffId)) {
      setSelectedStaffId(matches[0].id);
    }
  };

  const counts = useMemo(
    () => ({
      all: absences.length,
      pendingSign: absences.filter((a) => a.absenceType === 'إذن بالغياب' && !a.signedPaperReturned)
        .length,
      phoneUnexcused: absences.filter(
        (a) => a.absenceType === 'إخبار هاتفي' || a.absenceType === 'غياب بدون إذن'
      ).length,
      notResumed: absences.filter((a) => a.status !== 'التحق بعمله').length,
    }),
    [absences]
  );

  const filteredAbsences = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...absences]
      .filter((a) => {
        if (quickFilter === 'pending-sign') {
          return a.absenceType === 'إذن بالغياب' && !a.signedPaperReturned;
        }
        if (quickFilter === 'phone-unexcused') {
          return a.absenceType === 'إخبار هاتفي' || a.absenceType === 'غياب بدون إذن';
        }
        if (quickFilter === 'not-resumed') {
          return a.status !== 'التحق بعمله';
        }
        return true;
      })
      .filter((a) => (categoryFilter === 'الكل' ? true : a.staffCategory === categoryFilter))
      .filter((a) => {
        if (!q) return true;
        return (
          a.staffName.toLowerCase().includes(q) ||
          a.ppr.includes(q) ||
          a.reason.toLowerCase().includes(q) ||
          a.staffCategory.toLowerCase().includes(q) ||
          a.absenceType.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.requestDate.localeCompare(a.requestDate));
  }, [absences, quickFilter, categoryFilter, searchTerm]);

  const careerStaffMember = useMemo(
    () => (careerStaffId ? staff.find((s) => s.id === careerStaffId) ?? staff[0] ?? null : null),
    [careerStaffId, staff]
  );

  const careerRecords = useMemo(() => {
    if (!careerStaffMember) return [];
    return [...absences]
      .filter(
        (a) =>
          a.staffId === careerStaffMember.id ||
          (a.ppr && a.ppr === careerStaffMember.ppr) ||
          a.staffName === careerStaffMember.fullName
      )
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
  }, [absences, careerStaffMember]);

  const careerStats = useMemo(() => {
    const totalDays = careerRecords.reduce((acc, r) => acc + (r.daysCount || 0), 0);
    const permissionsCount = careerRecords.filter((r) => r.absenceType === 'إذن بالغياب').length;
    const unexcusedOrPhone = careerRecords.filter(
      (r) => r.absenceType === 'غياب بدون إذن' || r.absenceType === 'إخبار هاتفي'
    ).length;
    return {
      totalEvents: careerRecords.length,
      totalDays,
      permissionsCount,
      unexcusedOrPhone,
    };
  }, [careerRecords]);

  // Step 1: Director prints permission slip -> auto-logs request timestamp immediately
  const handlePrintAndLogPermission = (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === selectedStaffId) ?? staff[0];
    if (!member) return;

    const nextNum = String(absences.length + 45).padStart(3, '0');
    const record: StaffAbsenceRecord = {
      id: `SABS-${Date.now()}`,
      staffId: member.id,
      staffName: member.fullName,
      staffCategory: member.category,
      ppr: member.ppr,
      role: `${member.role} - ${member.subjectOrDept}`,
      absenceType: 'إذن بالغياب',
      requestDate: getNowTimestamp(),
      startDate,
      expectedReturnDate: expectedReturnDate || startDate,
      resumptionDate: '',
      daysCount: Math.max(1, daysCount),
      reason: reason.trim(),
      signedPaperReturned: false,
      permissionNumber: `${nextNum}/2026`,
      status: 'في انتظار التوقيع',
      recordedBy: currentUserLabel,
    };

    onAddAbsence(record);
    setReason('');
    setActiveDialog(null);
    setPreviewRecord(record);
    onNotify?.(
      `تم تسجيل طلب الإذن بالغياب للموظف(ة) ${member.fullName} بتاريخ ${record.requestDate}`,
      'success'
    );

    setTimeout(() => {
      printDocument({
        element: previewDocRef.current,
        title: `إذن_بالغياب_${member.fullName}`,
      });
    }, 150);
  };

  // Register other cases (إخبار هاتفي / غياب بدون إذن / رخصة مرضية / مأمورية)
  const handleCreateOtherCase = (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === selectedStaffId) ?? staff[0];
    if (!member) return;

    const nextNum = String(absences.length + 45).padStart(3, '0');
    const defaultReason =
      absenceType === 'إخبار هاتفي'
        ? `اتصال هاتفي على الساعة ${phoneCallTime} للتبليغ عن تعذر الحضور`
        : absenceType === 'غياب بدون إذن'
        ? 'تغيب بدون إذن مسبق وبدون إشعار'
        : 'ملف إداري / شهادة طبية قيد الإيداع';

    const record: StaffAbsenceRecord = {
      id: `SABS-${Date.now()}`,
      staffId: member.id,
      staffName: member.fullName,
      staffCategory: member.category,
      ppr: member.ppr,
      role: `${member.role} - ${member.subjectOrDept}`,
      absenceType,
      requestDate: getNowTimestamp(),
      phoneCallTime: absenceType === 'إخبار هاتفي' ? phoneCallTime : undefined,
      startDate,
      expectedReturnDate: expectedReturnDate || startDate,
      resumptionDate: '',
      daysCount: Math.max(1, daysCount),
      reason: reason.trim() || defaultReason,
      signedPaperReturned: false,
      permissionNumber: `${nextNum}/2026`,
      status:
        absenceType === 'إخبار هاتفي' || absenceType === 'غياب بدون إذن'
          ? 'في انتظار التبرير'
          : 'متغيب حالياً',
      recordedBy: currentUserLabel,
    };

    onAddAbsence(record);
    setReason('');
    setActiveDialog(null);
    onNotify?.(`تم تسجيل حالة (${absenceType}) للموظف(ة) ${member.fullName} في السجل`, 'success');
  };

  // Step 2: Employee hands back signed paper -> Director saves reason inline in the register
  const handleSaveSignedSlipReason = (record: StaffAbsenceRecord) => {
    const newReason = (reasonDrafts[record.id] ?? record.reason).trim();
    const updated: StaffAbsenceRecord = {
      ...record,
      reason: newReason || 'تم تقديم الورقة الموقعة',
      signedPaperReturned: true,
      status: record.resumptionDate ? 'التحق بعمله' : 'متغيب حالياً',
    };
    onUpdateAbsence(updated);
    if (previewRecord?.id === record.id) setPreviewRecord(updated);
    setEditingReasonId(null);
    onNotify?.(`تم تأكيد الورقة الموقعة وحفظ السبب للموظف(ة) ${record.staffName}`, 'success');
  };

  const handleRecordResumption = (record: StaffAbsenceRecord, dateValue?: string) => {
    const finalDate =
      dateValue ||
      resumptionDrafts[record.id] ||
      record.expectedReturnDate ||
      new Date().toISOString().slice(0, 10);
    const updated: StaffAbsenceRecord = {
      ...record,
      resumptionDate: finalDate,
      status: 'التحق بعمله',
    };
    onUpdateAbsence(updated);
    if (previewRecord?.id === record.id) setPreviewRecord(updated);
    setEditingResumptionId(null);
    if (quickFilter === 'not-resumed') {
      setQuickFilter('all');
    }
    onNotify?.(
      `تم تسجيل تاريخ الالتحاق (${finalDate}) وحفظ السجل في المسار المهني للموظف(ة) ${record.staffName}`,
      'success'
    );
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName.trim()) return;
    const roleByCategory: Record<StaffCategory, string> = {
      أستاذ: 'أستاذ(ة) التعليم الثانوي التأهيلي',
      إداري: 'إطار إداري / ملحق',
      سائق: 'سائق سيارة المصلحة / النقل المدرسي',
      مساعدة: 'مساعدة تقنية وإدارية',
      'عون خدمة': 'عون حراسة ونظافة',
    };
    const created: StaffMember = {
      id: `STF-${Date.now()}`,
      ppr: newStaffPpr.trim() || String(1800000 + staff.length),
      fullName: newStaffName.trim(),
      category: newStaffCategory,
      role: roleByCategory[newStaffCategory],
      subjectOrDept: newStaffSubject.trim() || newStaffCategory,
      phone: '0660000000',
    };
    onAddStaff(created);
    setStaffSelectCategory('الكل');
    setSelectedStaffId(created.id);
    setNewStaffName('');
    setNewStaffPpr('');
    setNewStaffSubject('');
    setActiveDialog('permission');
    onNotify?.(`تمت إضافة ${created.fullName} (${created.category}) إلى لائحة الموظفين`, 'success');
  };

  return (
    <ModuleModal
      title={t('staffAbsence')}
      subtitle={
        language === 'fr'
          ? `Suivi des absences, autorisations et reprises de service du personnel — ${schoolInfo.institution}`
          : `تتبع الغيابات، الأذون، وتاريخ الالتحاق (أطر التدريس، الإداريون، السائقون، والمساعدات) — ${schoolInfo.institution}`
      }
      onClose={onClose}
    >
      <div className={`space-y-3.5 ${previewRecord || careerStaffMember ? 'no-print' : ''}`}>
        {/* Clean Top Action Bar: Primary Button "طلب الإذن بالغياب" + Secondary Actions */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-white p-3 border border-slate-300 rounded">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setReason('');
                setActiveDialog('permission');
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-extrabold bg-blue-700 hover:bg-blue-800 text-white rounded shadow-sm cursor-pointer transition-colors"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>{isFr ? "Demande d'autorisation d'absence" : 'طلب الإذن بالغياب'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setReason('');
                setActiveDialog('other-absence');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 rounded cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{isFr ? 'Enregistrer absence (tél / sans aut.)' : 'تسجيل غياب (هاتفي / بدون إذن)'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCareerStaffId(staff[0]?.id ?? null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-400 rounded cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              <span>{isFr ? 'Historique professionnel' : 'السجل المهني للموظفين'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveDialog('add-staff')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 rounded cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{isFr ? 'Ajouter employé' : 'إضافة موظف'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  filteredAbsences.map((a, idx) => ({
                    'ر.ت': idx + 1,
                    'رقم المرجع': a.permissionNumber,
                    'الموظف(ة)': a.staffName,
                    'الفئة': a.staffCategory,
                    'رقم التأجير': a.ppr,
                    'نوع الغياب': a.absenceType,
                    'تاريخ الطلب / التبليغ': a.requestDate,
                    'من': a.startDate,
                    'إلى': a.expectedReturnDate,
                    'تاريخ الالتحاق': a.resumptionDate || 'لم يلتحق بعد',
                    'الورقة الموقعة': a.signedPaperReturned ? 'نعم' : 'لا',
                    'السبب': a.reason || 'في انتظار إدخال السبب',
                    'الوضعية': a.status,
                  })),
                  'سجل_غياب_الموظفين',
                  'سجل_غياب_الموظفين.xlsx'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
            </button>
          </div>
        </div>

        {/* Slim Filter & Search Bar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-2.5 border border-slate-300 rounded">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: isFr ? `Tous (${counts.all})` : `الكل (${counts.all})` },
                { id: 'pending-sign', label: isFr ? `Attente fiche signée (${counts.pendingSign})` : `بانتظار الورقة الموقعة (${counts.pendingSign})` },
                { id: 'phone-unexcused', label: isFr ? `Tél / Sans aut. (${counts.phoneUnexcused})` : `هاتفي / بدون إذن (${counts.phoneUnexcused})` },
                { id: 'not-resumed', label: isFr ? `Pas encore repris (${counts.notResumed})` : `لم يلتحق بعد (${counts.notResumed})` },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setQuickFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-bold rounded border cursor-pointer transition-colors ${
                  quickFilter === f.id
                    ? 'bg-[#a4463f] text-white border-[#7e2822]'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {f.label}
              </button>
            ))}

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded bg-white"
            >
              <option value="الكل">{isFr ? 'Toutes les catégories' : 'كل الفئات'}</option>
              {STAFF_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {formatStaffCategory(cat)}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={isFr ? 'Recherche par nom, catégorie, motif...' : 'بحث بالاسم، الفئة، أو السبب...'}
            className="px-3 py-1.5 text-xs border border-slate-300 rounded w-full sm:w-60 focus:outline-none focus:border-blue-600"
          />
        </div>

        {/* MAIN VIEW: Clean Absence Register Table */}
        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-right">
              <thead className="bg-slate-100 border-b border-slate-300 text-slate-800">
                <tr>
                  <th className="p-2.5">{isFr ? 'Employé(e)' : 'الموظف(ة)'}</th>
                  <th className="p-2.5">{isFr ? "Type d'absence" : 'نوع الغياب'}</th>
                  <th className="p-2.5">{isFr ? 'Date demande / Avis' : 'تاريخ الطلب / التبليغ'}</th>
                  <th className="p-2.5">{isFr ? 'Période' : 'فترة الغياب'}</th>
                  <th className="p-2.5">{isFr ? 'Motif & Billet signé' : 'السبب والورقة الموقعة'}</th>
                  <th className="p-2.5">{isFr ? 'Date reprise' : 'تاريخ الالتحاق'}</th>
                  <th className="p-2.5">{isFr ? 'Statut' : 'الوضعية'}</th>
                  <th className="p-2.5 no-print">{isFr ? 'Actions' : 'إجراءات'}</th>
                </tr>
              </thead>
              <tbody>
                {filteredAbsences.map((a) => {
                  const isEditingReason = editingReasonId === a.id;
                  const isEditingResumption = editingResumptionId === a.id;
                  const draftResumption =
                    resumptionDrafts[a.id] ??
                    a.resumptionDate ??
                    a.expectedReturnDate ??
                    new Date().toISOString().slice(0, 10);

                  return (
                    <tr key={a.id} className="border-b border-slate-200 hover:bg-slate-50 align-top">
                      <td className="p-2.5">
                        <button
                          type="button"
                          onClick={() => setCareerStaffId(a.staffId)}
                          title="عرض السجل المهني لغيابات هذا الموظف"
                          className="text-right font-bold text-slate-900 hover:text-blue-700 hover:underline cursor-pointer inline-flex items-center gap-1"
                        >
                          <span>{a.staffName}</span>
                          <History className="w-3 h-3 text-slate-400 shrink-0 no-print" />
                        </button>
                        <div className="text-[11px] text-slate-500">
                          {a.staffCategory} · <span className="font-mono">{a.ppr}</span>
                        </div>
                      </td>

                      <td className="p-2.5 font-bold whitespace-nowrap">
                        <span
                          className={
                            a.absenceType === 'غياب بدون إذن'
                              ? 'text-red-700'
                              : a.absenceType === 'إخبار هاتفي'
                              ? 'text-sky-700'
                              : a.absenceType === 'إذن بالغياب'
                              ? 'text-blue-800'
                              : 'text-slate-800'
                          }
                        >
                          {formatAbsenceType(a.absenceType)}
                        </span>
                        {a.phoneCallTime && (
                          <span className="block text-[11px] text-sky-700 tabular-nums font-normal">
                            اتصل على: {a.phoneCallTime}
                          </span>
                        )}
                      </td>

                      <td className="p-2.5 tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        <div>{a.requestDate}</div>
                        {a.recordedBy && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            سُجل بواسطة: {a.recordedBy}
                          </div>
                        )}
                      </td>

                      <td className="p-2.5 tabular-nums text-xs whitespace-nowrap">
                        <div>{a.startDate}</div>
                        <div className="text-slate-500">{a.daysCount} {isFr ? 'j' : 'يوم'}</div>
                      </td>

                      <td className="p-2.5 min-w-[200px] max-w-[260px]">
                        {isEditingReason ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={reasonDrafts[a.id] ?? a.reason}
                              onChange={(e) =>
                                setReasonDrafts((prev) => ({ ...prev, [a.id]: e.target.value }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveSignedSlipReason(a);
                                if (e.key === 'Escape') setEditingReasonId(null);
                              }}
                              placeholder={isFr ? 'Saisir le motif...' : 'أدخل سبب الغياب...'}
                              className="w-full px-2 py-1 text-xs border border-blue-500 rounded bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveSignedSlipReason(a)}
                              className="px-2 py-1 text-xs font-bold bg-emerald-600 text-white rounded cursor-pointer shrink-0"
                            >
                              {isFr ? 'Enregistrer' : 'حفظ'}
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-1">
                            <div className="text-xs text-slate-800">
                              {a.reason || (
                                <span className="text-amber-700 font-semibold">
                                  {isFr ? 'En attente de la fiche signée' : 'في انتظار إرجاع الورقة موقعة'}
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingReasonId(a.id);
                                setReasonDrafts((prev) => ({ ...prev, [a.id]: a.reason }));
                              }}
                              className="no-print inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>
                                {isFr
                                  ? (a.absenceType === 'إذن بالغياب' && !a.signedPaperReturned
                                    ? 'Valider fiche signée & motif'
                                    : 'Modifier le motif')
                                  : (a.absenceType === 'إذن بالغياب' && !a.signedPaperReturned
                                    ? 'تسجيل الورقة الموقعة والسبب'
                                    : 'تعديل السبب')}
                              </span>
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="p-2.5 whitespace-nowrap">
                        {isEditingResumption ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="date"
                              value={draftResumption}
                              onChange={(e) =>
                                setResumptionDrafts((prev) => ({
                                  ...prev,
                                  [a.id]: e.target.value,
                                }))
                              }
                              className="px-1.5 py-1 text-xs border border-emerald-500 rounded tabular-nums bg-white"
                            />
                            <button
                              type="button"
                              onClick={() => handleRecordResumption(a, draftResumption)}
                              className="p-1 bg-emerald-600 text-white rounded cursor-pointer"
                              title="تأكيد"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingResumptionId(null)}
                              className="p-1 bg-slate-200 text-slate-700 rounded cursor-pointer"
                              title="إلغاء"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : a.resumptionDate ? (
                          <button
                            type="button"
                            onClick={() => setEditingResumptionId(a.id)}
                            title="انقر لتعديل تاريخ الالتحاق"
                            className="tabular-nums font-bold text-emerald-800 hover:underline cursor-pointer"
                          >
                            {a.resumptionDate}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setEditingResumptionId(a.id)}
                            className="no-print inline-flex items-center gap-1 px-2 py-1 text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 rounded hover:bg-emerald-100 cursor-pointer"
                          >
                            <CalendarCheck className="w-3.5 h-3.5" />
                            <span>تسجيل الالتحاق</span>
                          </button>
                        )}
                      </td>

                      <td className="p-2.5 whitespace-nowrap">
                        <span
                          className={`text-xs font-bold ${
                            a.status === 'التحق بعمله'
                              ? 'text-emerald-700'
                              : a.status === 'في انتظار التوقيع'
                              ? 'text-amber-700'
                              : 'text-red-700'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>

                      <td className="p-2.5 no-print whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewRecord(a)}
                            className="p-1.5 bg-amber-100 text-amber-900 rounded border border-amber-300 hover:bg-amber-200 cursor-pointer"
                            title="معاينة وطباعة الوثيقة"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>

                          {a.status === 'التحق بعمله' || a.resumptionDate ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-300 rounded"
                              title="سجل مؤرشف ومحفوظ في المسار المهني للموظف"
                            >
                              <Lock className="w-3 h-3" />
                              <span>محفوظ</span>
                            </span>
                          ) : confirmDeleteId === a.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteAbsence(a.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 text-[11px] font-bold bg-red-600 text-white rounded cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 text-[11px] font-bold bg-slate-200 text-slate-700 rounded cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(a.id)}
                              className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                              title="حذف (قبل تسجيل الالتحاق)"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredAbsences.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500">
                      لا توجد سجلات غياب مطابقة للتصفية الحالية.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* FOCUSED DIALOG 1: طلب الإذن بالغياب */}
      {activeDialog === 'permission' && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3"
          onClick={() => setActiveDialog(null)}
        >
          <div
            className="w-full max-w-lg bg-white border-2 border-slate-900 rounded shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-blue-800 text-white px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileCheck2 className="w-5 h-5" />
                <h3 className="font-extrabold text-base">{isFr ? "Demande et impression d'autorisation d'absence" : 'طلب وطباعة الإذن بالغياب'}</h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
                className="p-1 hover:bg-white/15 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePrintAndLogPermission} className="p-4 space-y-3.5">
              <p className="text-xs text-slate-600 bg-blue-50 border border-blue-200 rounded p-2.5">
                {isFr
                  ? "Lors de l'impression, le système enregistre automatiquement la demande dans le registre. Le motif pourra être complété dès le retour de la fiche signée."
                  : 'عند الطباعة يقوم النظام تلقائياً بتسجيل تاريخ وساعة طلب الإذن في السجل، ويمكنك إضافة السبب لاحقاً فور إرجاع الموظف للورقة موقعة.'}
              </p>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-500 ml-1">{isFr ? 'Catégorie :' : 'الفئة:'}</span>
                  {(['الكل', ...STAFF_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSelectStaffCategory(cat)}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded border cursor-pointer ${
                        staffSelectCategory === cat
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {formatStaffCategory(cat)}
                    </button>
                  ))}
                </div>

                <label className="block text-xs font-bold text-slate-700">
                  {isFr ? `Employé(e) (${filteredStaffForSelect.length})` : `الموظف(ة) (${filteredStaffForSelect.length})`}
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                  >
                    {filteredStaffForSelect.map((st) => (
                      <option key={st.id} value={st.id}>
                        [{st.category}] {st.fullName} — {st.subjectOrDept}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="text-xs font-bold text-slate-700">
                  {isFr ? 'Du date' : 'من تاريخ'}
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full px-2 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                  />
                </label>
                <label className="text-xs font-bold text-slate-700">
                  {isFr ? 'Au date' : 'إلى تاريخ'}
                  <input
                    type="date"
                    value={expectedReturnDate}
                    onChange={(e) => setExpectedReturnDate(e.target.value)}
                    className="mt-1 w-full px-2 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                  />
                </label>
                <label className="text-xs font-bold text-slate-700">
                  {isFr ? 'Durée (jours)' : 'المدة (أيام)'}
                  <input
                    type="number"
                    min={1}
                    max={15}
                    value={daysCount}
                    onChange={(e) => setDaysCount(Number(e.target.value))}
                    className="mt-1 w-full px-2 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                  />
                </label>
              </div>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Motif d\'absence (optionnel maintenant)' : 'سبب الغياب (اختياري الآن)'}
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={isFr ? 'Laisser vide pour signature manuelle ou saisir après...' : 'اتركه فارغاً ليملأه الموظف أو أدخله بعد توقيع الورقة...'}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{isFr ? 'Imprimer le billet et enregistrer' : 'طباعة ورقة الإذن وتسجيل الطلب'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FOCUSED DIALOG 2: تسجيل غياب (هاتفي / بدون إذن / رخصة مرضية) */}
      {activeDialog === 'other-absence' && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3"
          onClick={() => setActiveDialog(null)}
        >
          <div
            className="w-full max-w-lg bg-white border-2 border-slate-900 rounded shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#a4463f] text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-extrabold text-base">{isFr ? "Enregistrer une absence dans le registre" : 'تسجيل حالة غياب في السجل'}</h3>
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
                className="p-1 hover:bg-white/15 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateOtherCase} className="p-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'إخبار هاتفي', icon: PhoneCall },
                    { id: 'غياب بدون إذن', icon: AlertTriangle },
                    { id: 'رخصة مرضية', icon: FileCheck2 },
                    { id: 'مأمورية / تكوين', icon: ClipboardList },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = absenceType === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAbsenceType(item.id)}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold rounded border cursor-pointer ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{formatAbsenceType(item.id)}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[11px] font-bold text-slate-500 ml-1">الفئة:</span>
                  {(['الكل', ...STAFF_CATEGORIES] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => handleSelectStaffCategory(cat)}
                      className={`px-2 py-0.5 text-[11px] font-bold rounded border cursor-pointer ${
                        staffSelectCategory === cat
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <select
                  value={selectedStaffId}
                  onChange={(e) => setSelectedStaffId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  {filteredStaffForSelect.map((st) => (
                    <option key={st.id} value={st.id}>
                      [{st.category}] {st.fullName} — {st.subjectOrDept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <label className="text-xs font-bold text-slate-700">
                  تاريخ الغياب
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="mt-1 w-full px-2 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                  />
                </label>

                {absenceType === 'إخبار هاتفي' ? (
                  <label className="text-xs font-bold text-sky-800">
                    ساعة الاتصال
                    <input
                      type="time"
                      value={phoneCallTime}
                      onChange={(e) => setPhoneCallTime(e.target.value)}
                      className="mt-1 w-full px-2 py-1.5 text-sm border border-sky-400 rounded tabular-nums bg-sky-50"
                    />
                  </label>
                ) : (
                  <label className="text-xs font-bold text-slate-700">
                    العودة المرتقبة
                    <input
                      type="date"
                      value={expectedReturnDate}
                      onChange={(e) => setExpectedReturnDate(e.target.value)}
                      className="mt-1 w-full px-2 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                    />
                  </label>
                )}

                <label className="text-xs font-bold text-slate-700">
                  المدة (أيام)
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={daysCount}
                    onChange={(e) => setDaysCount(Number(e.target.value))}
                    className="mt-1 w-full px-2 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                  />
                </label>
              </div>

              <label className="block text-xs font-bold text-slate-700">
                السبب / التفاصيل
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={
                    absenceType === 'إخبار هاتفي'
                      ? 'ملخص المكالمة الهاتفية وسبب الغياب المصرّح به...'
                      : absenceType === 'غياب بدون إذن'
                      ? 'تفاصيل التغيب بدون إذن (الحصص / الملاحظات)...'
                      : 'المبرر أو رقم الشهادة الطبية...'
                  }
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isFr ? 'Enregistrer dans le registre' : 'تسجيل في السجل'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FOCUSED DIALOG 3: إضافة موظف جديد */}
      {activeDialog === 'add-staff' && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3"
          onClick={() => setActiveDialog(null)}
        >
          <div
            className="w-full max-w-md bg-white border-2 border-slate-900 rounded shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
              <h3 className="font-extrabold text-base">{isFr ? 'Ajouter un employé à la liste' : 'إضافة موظف جديد إلى اللائحة'}</h3>
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
                className="p-1 hover:bg-white/15 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="p-4 space-y-3">
              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Nom complet' : 'الاسم الكامل'}
                <input
                  type="text"
                  required
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  placeholder={isFr ? 'Nom et Prénom...' : 'الاسم والنسب...'}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs font-bold text-slate-700">
                  {isFr ? 'Catégorie' : 'الفئة'}
                  <select
                    value={newStaffCategory}
                    onChange={(e) => setNewStaffCategory(e.target.value as StaffCategory)}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                  >
                    {STAFF_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  {isFr ? 'N° PPR / Matricule' : 'رقم التأجير / البطاقة'}
                  <input
                    type="text"
                    value={newStaffPpr}
                    onChange={(e) => setNewStaffPpr(e.target.value)}
                    placeholder="مثال: 1845210"
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded font-mono"
                  />
                </label>
              </div>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Matière / Fonction' : 'المادة / المهمة'}
                <input
                  type="text"
                  value={newStaffSubject}
                  onChange={(e) => setNewStaffSubject(e.target.value)}
                  placeholder={isFr ? 'Mathématiques, Transport, Secrétariat...' : 'الرياضيات، النقل المدرسي، الكتابة...'}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setActiveDialog(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-bold bg-slate-900 hover:bg-slate-800 text-white rounded cursor-pointer"
                >
                  {isFr ? 'Enregistrer l\'employé' : 'حفظ الموظف'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CLEAN PRINTABLE DOCUMENT OVERLAY */}
      {previewRecord && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 print:static print:bg-transparent print:p-0 print:block"
          onClick={() => setPreviewRecord(null)}
        >
          <div
            ref={previewDocRef}
            className="w-full max-w-2xl bg-white border-2 border-slate-900 rounded shadow-2xl p-6 space-y-5 print:max-w-none print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b pb-3">
              <span className="font-bold text-sm text-slate-800">{isFr ? 'Aperçu du document administratif pour impression' : 'معاينة الوثيقة الإدارية للطباعة'}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    printDocument({
                      element: previewDocRef.current,
                      title: `وثيقة_غياب_${previewRecord.staffName}`,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 border border-slate-900 rounded cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{isFr ? 'Imprimer le document' : 'طباعة الوثيقة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadPrintableDocument(
                      previewDocRef.current,
                      `وثيقة_غياب_${previewRecord.staffName}`
                    );
                    onNotify?.('تم تنزيل الوثيقة بصيغة جاهزة للطباعة أو الحفظ كـ PDF', 'success');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Document / PDF' : 'ملف للطباعة / PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewRecord(null)}
                  className="px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
                >
                  {isFr ? 'Fermer' : 'إغلاق'}
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between text-xs font-bold border-b-2 border-slate-800 pb-3">
                <div>
                  <div>المملكة المغربية</div>
                  <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                  <div>{schoolInfo.academy}</div>
                  <div>{schoolInfo.directorate}</div>
                  <div>{schoolInfo.institution}</div>
                </div>
                <div className="text-left">
                  <div>المرجع: {previewRecord.permissionNumber}</div>
                  <div className="tabular-nums">تاريخ التسجيل: {previewRecord.requestDate}</div>
                  <div>الموسم: {schoolInfo.academicYear}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-400 rounded font-extrabold text-lg">
                {previewRecord.resumptionDate
                  ? 'إشعار باستئناف العمل (تاريخ الالتحاق)'
                  : previewRecord.absenceType === 'غياب بدون إذن'
                  ? 'استفسار إداري حول التغيب بدون إذن مسبق'
                  : 'طلب وإذن بالتغيب عن العمل'}
              </div>

              <div className="text-sm leading-8 space-y-1.5">
                <div>
                  السيد(ة): <strong>{previewRecord.staffName}</strong> (الصفة:{' '}
                  <strong>{previewRecord.staffCategory}</strong>)
                </div>
                <div>
                  رقم التأجير / البطاقة: <strong className="font-mono">{previewRecord.ppr}</strong> ·
                  الإطار والمصلحة: <strong>{previewRecord.role}</strong>
                </div>
                <div>
                  نوع الحالة: <strong>{previewRecord.absenceType}</strong> · لمدة{' '}
                  <strong className="tabular-nums">{previewRecord.daysCount} يوم/أيام</strong>، ابتداءً
                  من <strong className="tabular-nums">{previewRecord.startDate}</strong> إلى غاية{' '}
                  <strong className="tabular-nums">{previewRecord.expectedReturnDate}</strong>.
                </div>
                <div>
                  <strong>سبب الغياب:</strong>{' '}
                  {previewRecord.reason ? (
                    <span>{previewRecord.reason}</span>
                  ) : (
                    <span className="inline-block border-b border-dotted border-slate-700 w-72 h-5 align-bottom" />
                  )}
                </div>
                {previewRecord.resumptionDate && (
                  <div className="p-2 bg-emerald-50 border border-emerald-300 rounded font-bold text-emerald-900">
                    تاريخ الالتحاق الفعلي واستئناف العمل:{' '}
                    <span className="tabular-nums">{previewRecord.resumptionDate}</span>
                  </div>
                )}
              </div>

              <div className="pt-8 flex justify-between text-xs font-bold border-t border-slate-300">
                <div className="space-y-8">
                  <div>توقيع الموظف(ة) المعني(ة):</div>
                  <div className="text-slate-400">.......................................</div>
                </div>
                <div className="space-y-8 text-left">
                  <div>موافقة وتوقيع مدير المؤسسة:</div>
                  <div className="text-slate-400">.......................................</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* EMPLOYEE CAREER ABSENCE HISTORY MODAL (السجل المهني للموظف) */}
      {careerStaffMember && !previewRecord && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 print:static print:bg-transparent print:p-0 print:block"
          onClick={() => setCareerStaffId(null)}
        >
          <div
            ref={careerDocRef}
            className="w-full max-w-4xl max-h-[90vh] flex flex-col bg-white border-2 border-slate-900 rounded shadow-2xl overflow-hidden print:max-h-none print:shadow-none print:border"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="no-print bg-slate-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    {isFr ? `Historique des absences : ${careerStaffMember.fullName}` : `السجل المهني لغيابات الموظف: ${careerStaffMember.fullName}`}
                  </h3>
                  <p className="text-[11px] text-slate-300">{isFr ? "Registre permanent de toutes les absences et reprises de service durant la carrière." : "أرشيف دائم لجميع الغيابات المسجلة وتواريخ الالتحاق بالعمل خلال المسيرة المهنية"}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    exportRowsToExcel(
                      careerRecords.map((r, i) => ({
                        'ر.ت': i + 1,
                        'المرجع': r.permissionNumber,
                        'الموظف(ة)': r.staffName,
                        'الفئة': r.staffCategory,
                        'نوع الغياب': r.absenceType,
                        'تاريخ البداية': r.startDate,
                        'المدة (أيام)': r.daysCount,
                        'تاريخ الالتحاق': r.resumptionDate || 'لم يلتحق بعد',
                        'السبب': r.reason,
                        'الوضعية': r.status,
                      })),
                      'السجل_المهني_للغيابات',
                      `السجل_المهني_${careerStaffMember.fullName}.xlsx`
                    )
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Excel</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printDocument({
                      element: careerDocRef.current,
                      title: `السجل_المهني_${careerStaffMember.fullName}`,
                    })
                  }
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 rounded cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Imprimer l\'état de carrière' : 'طباعة البيان المهني'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    downloadPrintableDocument(
                      careerDocRef.current,
                      `السجل_المهني_${careerStaffMember.fullName}`
                    );
                    onNotify?.('تم تنزيل البيان المهني جاهزاً للطباعة أو الحفظ كـ PDF', 'success');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white rounded cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ملف للطباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCareerStaffId(null)}
                  className="p-1.5 bg-white/10 hover:bg-white/20 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 space-y-4 overflow-y-auto">
              {/* Switch Employee Selector */}
              <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-300 rounded p-2.5">
                <span className="text-xs font-bold text-slate-700">{isFr ? 'Choisir un autre employé :' : 'اختيار موظف آخر:'}</span>
                <select
                  value={careerStaffMember.id}
                  onChange={(e) => setCareerStaffId(e.target.value)}
                  className="flex-1 min-w-[220px] px-3 py-1.5 text-sm border border-slate-300 rounded bg-white font-bold"
                >
                  {staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      [{st.category}] {st.fullName} — {st.subjectOrDept}
                    </option>
                  ))}
                </select>
              </div>

              {/* Printable Official Header */}
              <div className="flex flex-wrap justify-between items-start gap-3 text-xs font-bold border-b-2 border-slate-800 pb-3">
                <div>
                  <div>{schoolInfo.academy}</div>
                  <div>{schoolInfo.directorate}</div>
                  <div>{schoolInfo.institution}</div>
                </div>
                <div className="flex items-start gap-3 text-left">
                  <div>
                    <div>الموظف(ة): {careerStaffMember.fullName}</div>
                    <div>
                      الفئة: {careerStaffMember.category} · رقم التأجير/CIN:{' '}
                      <span className="font-mono">
                        {careerStaffMember.ppr}
                        {careerStaffMember.cin ? ` / ${careerStaffMember.cin}` : ''}
                      </span>
                    </div>
                    <div>
                      المادة / المهمة: {careerStaffMember.subjectOrDept}
                      {careerStaffMember.degree ? ` · الشهادة: ${careerStaffMember.degree}` : ''}
                    </div>
                    {(careerStaffMember.address || careerStaffMember.email) && (
                      <div className="text-[11px] font-normal text-slate-600">
                        {[careerStaffMember.address, careerStaffMember.email]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    )}
                  </div>
                  {careerStaffMember.photo && (
                    <img
                      src={careerStaffMember.photo}
                      alt={careerStaffMember.fullName}
                      className="w-12 h-12 rounded object-cover border border-slate-400 shrink-0"
                    />
                  )}
                </div>
              </div>

              {/* Career Summary Counters */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 border border-slate-300 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">{isFr ? 'Total cas d\'absence' : 'مجموع حالات الغياب'}</div>
                  <div className="text-xl font-extrabold text-slate-900 tabular-nums">
                    {careerStats.totalEvents}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-300 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">{isFr ? 'Total jours d\'absence' : 'مجموع أيام الغياب'}</div>
                  <div className="text-xl font-extrabold text-blue-800 tabular-nums">
                    {careerStats.totalDays} يوم
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-300 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">{isFr ? 'Autorisations accordées' : 'أذون بالغياب'}</div>
                  <div className="text-xl font-extrabold text-emerald-700 tabular-nums">
                    {careerStats.permissionsCount}
                  </div>
                </div>
                <div className="bg-slate-50 border border-slate-300 rounded p-2.5">
                  <div className="text-[11px] text-slate-500">{isFr ? 'Avis tél / Sans aut.' : 'إخبار هاتفي / بدون إذن'}</div>
                  <div className="text-xl font-extrabold text-red-700 tabular-nums">
                    {careerStats.unexcusedOrPhone}
                  </div>
                </div>
              </div>

              {/* Chronological Career History Table */}
              <div className="border border-slate-300 rounded overflow-hidden">
                <table className="w-full text-xs sm:text-sm text-right">
                  <thead className="bg-slate-100 border-b border-slate-300">
                    <tr>
                      <th className="p-2.5">{isFr ? 'Réf' : 'المرجع'}</th>
                      <th className="p-2.5">{isFr ? "Type d'absence" : 'نوع الغياب'}</th>
                      <th className="p-2.5">{isFr ? 'Date' : 'تاريخ الغياب'}</th>
                      <th className="p-2.5">{isFr ? 'Durée' : 'المدة'}</th>
                      <th className="p-2.5">{isFr ? 'Motif' : 'السبب المبرر'}</th>
                      <th className="p-2.5">{isFr ? 'Date reprise' : 'تاريخ الالتحاق'}</th>
                      <th className="p-2.5">{isFr ? 'Statut' : 'الوضعية'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careerRecords.map((r) => (
                      <tr key={r.id} className="border-b border-slate-200">
                        <td className="p-2.5 font-mono text-xs">{r.permissionNumber}</td>
                        <td className="p-2.5 font-bold">{formatAbsenceType(r.absenceType)}</td>
                        <td className="p-2.5 tabular-nums">{r.startDate}</td>
                        <td className="p-2.5 tabular-nums">{r.daysCount} {isFr ? 'j' : 'يوم'}</td>
                        <td className="p-2.5 text-slate-700">{r.reason || '—'}</td>
                        <td className="p-2.5 tabular-nums font-bold text-emerald-800">
                          {r.resumptionDate || 'لم يلتحق بعد'}
                        </td>
                        <td className="p-2.5 font-bold">
                          <span
                            className={
                              r.status === 'التحق بعمله' ? 'text-emerald-700' : 'text-amber-700'
                            }
                          >
                            {formatStaffStatus(r.status)}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {careerRecords.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-slate-500">
                          {isFr ? 'Aucune absence enregistrée pour cet employé — Dossier vierge.' : 'لا توجد أي غيابات مسجلة لهذا الموظف في مساره المهني — سجل نظيف.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </ModuleModal>
  );
};
