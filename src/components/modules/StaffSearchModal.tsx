import React, { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Printer,
  Search,
  Upload,
  UserCheck,
  Plus,
  Trash2,
  Edit,
  X,
  AlertTriangle,
} from 'lucide-react';
import type {
  SchoolInfo,
  StaffAbsenceRecord,
  StaffCategory,
  StaffMember,
} from '../../types/school';
import {
  downloadStaffTemplate,
  exportStaffToExcel,
  parseStaffExcelFile,
  resizeStaffPhotoFile,
} from '../../utils/excelUtils';
import { printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface StaffSearchModalProps {
  staff: StaffMember[];
  absences: StaffAbsenceRecord[];
  schoolInfo: SchoolInfo;
  onUpdateStaff: (updated: StaffMember) => void;
  onAddStaff?: (newStaff: StaffMember) => void;
  onBatchAddStaff?: (newStaffs: StaffMember[]) => void;
  onDeleteStaff?: (id: string) => void;
  onDeleteStaffs?: (ids: string[]) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

interface StaffTabSpec {
  category: StaffCategory;
  label: string;
}

interface StaffFormModalProps {
  initial?: StaffMember | null;
  defaultCategory: StaffCategory;
  isFr: boolean;
  onSave: (staff: StaffMember) => void;
  onClose: () => void;
}

const StaffFormModal: React.FC<StaffFormModalProps> = ({
  initial,
  defaultCategory,
  isFr,
  onSave,
  onClose,
}) => {
  const [fullName, setFullName] = useState(initial?.fullName ?? '');
  const [category, setCategory] = useState<StaffCategory>(initial?.category ?? defaultCategory);
  const [subjectOrDept, setSubjectOrDept] = useState(initial?.subjectOrDept ?? '');
  const [role, setRole] = useState(initial?.role ?? '');
  const [ppr, setPpr] = useState(initial?.ppr ?? '');
  const [cin, setCin] = useState(initial?.cin ?? '');
  const [cnss, setCnss] = useState(initial?.cnss ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [degree, setDegree] = useState(initial?.degree ?? '');
  const [contractType, setContractType] = useState<StaffMember['contractType']>(initial?.contractType ?? 'قار');
  const [hireDate, setHireDate] = useState(initial?.hireDate ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    const item: StaffMember = {
      id: initial?.id ?? `STF-${Date.now()}`,
      fullName: fullName.trim(),
      category,
      subjectOrDept: subjectOrDept.trim() || (category === 'أستاذ' ? 'عام' : category),
      role: role.trim() || category,
      ppr: ppr.trim() || cin.trim() || cnss.trim() || String(Math.floor(100000 + Math.random() * 900000)),
      cin: cin.trim() || undefined,
      cnss: cnss.trim() || undefined,
      phone: phone.trim(),
      email: email.trim(),
      degree: degree.trim(),
      contractType,
      hireDate: hireDate || new Date().toISOString().slice(0, 10),
      address: address.trim(),
      photo: initial?.photo,
    };
    onSave(item);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg border border-slate-300 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-slate-800 text-white">
          <h3 className="font-bold text-sm">
            {initial ? (isFr ? "Modifier l'employé" : 'تعديل بيانات الموظف') : (isFr ? 'Ajouter un nouvel employé' : 'إضافة موظف / أستاذ جديد')}
          </h3>
          <button type="button" onClick={onClose} className="p-1 hover:bg-slate-700 rounded cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-4 space-y-3 text-xs sm:text-sm max-h-[80vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Nom complet' : 'الاسم الكامل'}</label>
              <input required type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" placeholder={isFr ? "ex: M. Rachid Alami" : "مثال: ذ. رشيد العلمي"} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Catégorie' : 'الفئة'}</label>
              <select value={category} onChange={(e) => setCategory(e.target.value as StaffCategory)} className="w-full px-2.5 py-1.5 border rounded bg-white">
                <option value="أستاذ">{isFr ? 'Enseignant' : 'أستاذ'}</option>
                <option value="إداري">{isFr ? 'Administration' : 'إداري'}</option>
                <option value="عون خدمة">{isFr ? 'Agent de service' : 'عون خدمة'}</option>
                <option value="سائق">{isFr ? 'Chauffeur' : 'سائق'}</option>
                <option value="مساعدة">{isFr ? 'Assistante' : 'مساعدة'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                {category === 'أستاذ'
                  ? (isFr ? 'Matière enseignée' : 'المادة المدرسة')
                  : category === 'إداري'
                  ? (isFr ? 'Fonction administrative' : 'المهمة / المنصب الإداري')
                  : category === 'سائق'
                  ? (isFr ? 'Ligne / Bus affecté' : 'المهمة / خط السير والحافلة')
                  : category === 'مساعدة'
                  ? (isFr ? 'Mission / Section' : 'المهمة / القسم المكلفة به')
                  : (isFr ? 'Mission' : 'المهمة ومجال العمل')}
              </label>
              <input
                type="text"
                value={subjectOrDept}
                onChange={(e) => setSubjectOrDept(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded"
                placeholder={
                  category === 'أستاذ'
                    ? 'مثال: الرياضيات، العربية، الفرنسية...'
                    : category === 'إداري'
                    ? 'مثال: حارس عام للخارجية، مقتصد، كاتب...'
                    : category === 'سائق'
                    ? 'مثال: سائق حافلة 2 (خط حي السلام)...'
                    : category === 'مساعدة'
                    ? 'مثال: مرافقة حافلة، مساعدة روض الأطفال...'
                    : 'مثال: حارس أمن، عون نظافة، صيانة...'
                }
              />
            </div>
            {(category === 'أستاذ' || category === 'إداري') ? (
              <div>
                <label className="block text-xs font-semibold mb-1">{isFr ? 'N° Somme (PPR)' : 'رقم التأجير (PPR)'}</label>
                <input type="text" value={ppr} onChange={(e) => setPpr(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold mb-1">{isFr ? 'N° CNSS' : 'رقم الضمان الاجتماعي (CNSS)'}</label>
                <input type="text" value={cnss} onChange={(e) => setCnss(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'CIN' : 'رقم البطاقة الوطنية (CIN)'}</label>
              <input type="text" value={cin} onChange={(e) => setCin(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" />
            </div>
            {category === 'إداري' && (
              <div>
                <label className="block text-xs font-semibold mb-1">{isFr ? 'N° CNSS (Optionnel)' : 'رقم الضمان الاجتماعي (CNSS)'}</label>
                <input type="text" value={cnss} onChange={(e) => setCnss(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Type de contrat' : 'نوع العقد'}</label>
              <select value={contractType} onChange={(e) => setContractType(e.target.value as StaffMember['contractType'])} className="w-full px-2.5 py-1.5 border rounded bg-white">
                <option value="قار">{isFr ? 'Titulaire' : 'قار'}</option>
                <option value="غير قار">{isFr ? 'Non titulaire' : 'غير قار'}</option>
                <option value="بالساعات">{isFr ? 'À la vacation' : 'بالساعات'}</option>
                <option value="مؤقت">{isFr ? 'Temporaire' : 'مؤقت'}</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? "Date d'embauche" : 'تاريخ الالتحاق'}</label>
              <input type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} className="w-full px-2.5 py-1.5 border rounded font-mono tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                {category === 'سائق'
                  ? (isFr ? 'Permis de conduire' : 'رخصة السياقة وصنفها')
                  : category === 'مساعدة' || category === 'عون خدمة'
                  ? (isFr ? 'Formation / Diplôme' : 'الدبلوم / شهادة التكوين')
                  : (isFr ? 'Diplôme obtenu' : 'الشهادة المحصل عليها')}
              </label>
              <input
                type="text"
                value={degree}
                onChange={(e) => setDegree(e.target.value)}
                className="w-full px-2.5 py-1.5 border rounded"
                placeholder={
                  category === 'سائق'
                    ? 'مثال: رخصة صنف D رقم 08/123456'
                    : category === 'إداري'
                    ? 'مثال: ماستر في التسيير، إجازة...'
                    : category === 'أستاذ'
                    ? 'مثال: الإجازة + شهادة التأهيل التربوي'
                    : 'مثال: دبلوم تأهيل مهني، إسعافات أولية...'
                }
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Téléphone' : 'الهاتف'}</label>
              <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Email' : 'البريد الإلكتروني'}</label>
              <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-2.5 py-1.5 border rounded text-left" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold mb-1">{isFr ? 'Adresse' : 'العنوان'}</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full px-2.5 py-1.5 border rounded" />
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

const STAFF_TABS: StaffTabSpec[] = [
  { category: 'أستاذ', label: 'الأساتذة' },
  { category: 'إداري', label: 'الإدارة' },
  { category: 'عون خدمة', label: 'الأعوان' },
  { category: 'سائق', label: 'السائقون' },
  { category: 'مساعدة', label: 'المساعدات' },
];

export const StaffSearchModule: React.FC<StaffSearchModalProps> = ({
  staff,
  absences,
  schoolInfo,
  onUpdateStaff,
  onAddStaff,
  onBatchAddStaff,
  onDeleteStaff,
  onDeleteStaffs,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const staffTabs = useMemo(() => [
    { category: 'أستاذ' as StaffCategory, label: isFr ? 'Enseignants' : 'الأساتذة' },
    { category: 'إداري' as StaffCategory, label: isFr ? 'Administration' : 'الإدارة' },
    { category: 'عون خدمة' as StaffCategory, label: isFr ? 'Agents de service' : 'الأعوان' },
    { category: 'سائق' as StaffCategory, label: isFr ? 'Chauffeurs' : 'السائقون' },
    { category: 'مساعدة' as StaffCategory, label: isFr ? 'Assistantes' : 'المساعدات' },
  ], [isFr]);

  const [activeCategory, setActiveCategory] = useState<StaffCategory>('أستاذ');
  const [query, setQuery] = useState('');
  const [contractFilter, setContractFilter] = useState<string>('الكل');
  const [selectedStaffId, setSelectedStaffId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [staffToDelete, setStaffToDelete] = useState<StaffMember | null>(null);
  const [editingFromTable, setEditingFromTable] = useState<StaffMember | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBulkDeleteConfirm, setShowBulkDeleteConfirm] = useState(false);
  const cardPrintRef = useRef<HTMLDivElement>(null);
  const excelImportInputRef = useRef<HTMLInputElement>(null);

  const handleExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await parseStaffExcelFile(file, activeCategory, true);
      if (!parsed || parsed.length === 0) {
        onNotify?.(isFr ? 'Aucun employé trouvé dans le fichier' : 'لم يتم العثور على أي موظف في الملف المحدد', 'info');
        return;
      }
      if (onBatchAddStaff) {
        onBatchAddStaff(parsed);
      } else if (onAddStaff) {
        parsed.forEach((m) => onAddStaff(m));
      }
      onNotify?.(
        isFr
          ? `${parsed.length} employé(s) importé(s) avec succès`
          : `تم استيراد ${parsed.length} موظف(ة) بنجاح وإضافتهم إلى ${activeTabLabel}`,
        'success'
      );
    } catch (err) {
      console.error('Import error:', err);
      onNotify?.(isFr ? "Erreur lors de l'importation du fichier Excel" : 'حدث خطأ أثناء قراءة ملف الإكسيل', 'info');
    } finally {
      e.target.value = '';
    }
  };

  const countsByCategory = useMemo(() => {
    const map: Record<StaffCategory, number> = {
      أستاذ: 0,
      إداري: 0,
      'عون خدمة': 0,
      سائق: 0,
      مساعدة: 0,
    };
    for (const m of staff) {
      map[m.category] = (map[m.category] ?? 0) + 1;
    }
    return map;
  }, [staff]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return staff
      .filter((m) => m.category === activeCategory)
      .filter((m) =>
        contractFilter === 'الكل' ? true : (m.contractType ?? 'قار') === contractFilter
      )
      .filter((m) => {
        if (!q) return true;
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.subjectOrDept.toLowerCase().includes(q) ||
          (m.degree ?? '').toLowerCase().includes(q) ||
          m.ppr.toLowerCase().includes(q) ||
          (m.cin ?? '').toLowerCase().includes(q) ||
          (m.cnss ?? '').toLowerCase().includes(q) ||
          m.phone.toLowerCase().includes(q) ||
          (m.address ?? '').toLowerCase().includes(q) ||
          (m.email ?? '').toLowerCase().includes(q)
        );
      });
  }, [staff, activeCategory, contractFilter, query]);

  const activeMember = useMemo(() => {
    if (selectedStaffId) {
      const found = filtered.find((m) => m.id === selectedStaffId);
      if (found) return found;
    }
    return filtered[0] ?? null;
  }, [filtered, selectedStaffId]);

  const activeMemberAbsences = useMemo(() => {
    if (!activeMember) return { count: 0, days: 0 };
    const matched = absences.filter(
      (a) =>
        a.staffId === activeMember.id ||
        (a.ppr && a.ppr === activeMember.ppr) ||
        a.staffName === activeMember.fullName
    );
    return {
      count: matched.length,
      days: matched.reduce((acc, r) => acc + (r.daysCount || 0), 0),
    };
  }, [absences, activeMember]);

  const handlePhotoUpload = async (
    member: StaffMember,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeStaffPhotoFile(file);
      onUpdateStaff({ ...member, photo: dataUrl });
      onNotify?.(`تم تحديث صورة ${member.fullName} بنجاح`, 'success');
    } catch {
      onNotify?.('تعذر قراءة الصورة المختارة.', 'info');
    } finally {
      e.target.value = '';
    }
  };

  const activeTabLabel =
    staffTabs.find((t) => t.category === activeCategory)?.label ?? activeCategory;

  return (
    <ModuleModal
      title={t('staffSearch')}
      subtitle={
        language === 'fr'
          ? `Base de données RH (${staff.length} membres) — Onglet ${activeTabLabel}: ${filtered.length} résultat(s)`
          : `قاعدة بيانات الموارد البشرية (${staff.length} موظفاً) — تبويب ${activeTabLabel}: ${filtered.length} نتيجة`
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Category Tabs */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 border border-slate-300 rounded-md">
          <div className="flex flex-wrap items-center gap-1.5">
            {staffTabs.map((tab) => {
              const isActive = activeCategory === tab.category;
              return (
                <button
                  key={tab.category}
                  type="button"
                  onClick={() => {
                    setActiveCategory(tab.category);
                    setSelectedStaffId(null);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded border cursor-pointer transition-colors ${isActive
                    ? 'bg-[#a4463f] text-white border-[#7e2822]'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                    }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[11px] rounded tabular-nums ${isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                  >
                    {countsByCategory[tab.category]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Download Template */}
            <button
              type="button"
              onClick={() => downloadStaffTemplate(activeCategory)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer shadow-sm transition"
              title={isFr ? `Télécharger le modèle Excel (${activeTabLabel})` : `تحميل نموذج إكسيل فارغ (${activeTabLabel})`}
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isFr ? `Modèle (${activeTabLabel})` : `تحميل نموذج ${activeTabLabel} (Excel)`}</span>
            </button>

            {/* Import Excel */}
            <input
              type="file"
              ref={excelImportInputRef}
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => excelImportInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white rounded cursor-pointer shadow-sm transition"
              title={isFr ? `Importer une liste (${activeTabLabel}) depuis Excel` : `استيراد لائحة ${activeTabLabel} من ملف إكسيل`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{isFr ? `Importer ${activeTabLabel} (Excel)` : `استيراد ${activeTabLabel} (Excel)`}</span>
            </button>

            {/* Export Excel */}
            <button
              type="button"
              onClick={() => exportStaffToExcel(filtered, activeCategory)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer shadow-sm transition"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isFr ? `Exporter ${activeTabLabel} (Excel)` : `تصدير ${activeTabLabel} (Excel)`}</span>
            </button>
          </div>
        </div>

        {/* Search & Contract Filter */}
        <div className="no-print grid grid-cols-1 md:grid-cols-4 gap-3 bg-white p-3.5 border border-slate-300 rounded-md">
          <div className="md:col-span-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className={`w-4 h-4 text-slate-400 absolute ${isFr ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2`} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isFr
                    ? `Rechercher dans ${activeTabLabel} par nom, matière/poste, diplôme, PPR, CIN, téléphone...`
                    : `ابحث في ${activeTabLabel} بالاسم، المادة/المهمة، الشهادة، رقم التأجير، CIN، الهاتف، أو العنوان...`
                }
                className={`w-full ${isFr ? 'pl-9 pr-3' : 'pr-9 pl-3'} py-2 text-sm border border-slate-300 rounded focus:outline-none focus:border-blue-600`}
              />
            </div>
            {onAddStaff && (
              <button
                type="button"
                onClick={() => setShowAddModal(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shrink-0 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{isFr ? 'Ajouter' : 'إضافة موظف'}</span>
              </button>
            )}
          </div>
          <select
            value={contractFilter}
            onChange={(e) => setContractFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
          >
            <option value="الكل">{isFr ? 'Tous les types de contrat' : 'جميع أنواع العقود'}</option>
            <option value="قار">{isFr ? 'Titulaire' : 'قار'}</option>
            <option value="غير قار">{isFr ? 'Non titulaire' : 'غير قار'}</option>
            <option value="بالساعات">{isFr ? 'À la vacation' : 'بالساعات'}</option>
            <option value="مؤقت">{isFr ? 'Contrat temporaire / saisonnier' : 'عقد مؤقت / موسمي'}</option>
          </select>
        </div>

        {/* Bulk Selection Bar */}
        {selectedIds.size > 0 && (
          <div className="no-print flex items-center justify-between gap-3 bg-amber-50 p-3 border border-amber-300 rounded-md">
            <div className="flex items-center gap-3">
              <span className="text-sm font-bold text-amber-900">
                {isFr
                  ? `${selectedIds.size} employé(s) sélectionné(s)`
                  : `تم تحديد ${selectedIds.size} موظف(ة)`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(new Set(filtered.map((m) => m.id)));
                }}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {isFr ? 'Sélectionner tous les résultats filtrés' : 'تحديد كل النتائج المفلترة'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="text-xs font-semibold text-slate-600 hover:underline cursor-pointer"
              >
                {isFr ? 'Tout désélectionner' : 'إلغاء التحديد'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowBulkDeleteConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isFr ? `Supprimer (${selectedIds.size})` : `حذف (${selectedIds.size})`}</span>
            </button>
          </div>
        )}

        {/* Split Table + Detail Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-white border border-slate-300 rounded-md overflow-hidden">
            <div className="overflow-x-auto max-h-[54vh]">
              <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
                <thead className="bg-slate-100 text-slate-800 sticky top-0 border-b border-slate-300">
                  <tr>
                    {(onDeleteStaff || onDeleteStaffs) && (
                      <th className="p-2.5 w-8">
                        <input
                          type="checkbox"
                          checked={filtered.length > 0 && filtered.every((m) => selectedIds.has(m.id))}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedIds(new Set(filtered.map((m) => m.id)));
                            } else {
                              setSelectedIds(new Set());
                            }
                          }}
                          className="accent-[#a4463f] w-4 h-4 cursor-pointer"
                        />
                      </th>
                    )}
                    <th className="p-2.5">
                      {isFr
                        ? 'Photo & Nom'
                        : activeCategory === 'إداري'
                        ? 'الصورة واسم الموظف(ة)'
                        : activeCategory === 'سائق'
                        ? 'الصورة واسم السائق'
                        : activeCategory === 'مساعدة'
                        ? 'الصورة واسم المساعدة'
                        : activeCategory === 'عون خدمة'
                        ? 'الصورة واسم العون'
                        : 'الصورة واسم الأستاذ(ة)'}
                    </th>
                    <th className="p-2.5">
                      {isFr
                        ? activeCategory === 'أستاذ'
                          ? 'Matière'
                          : activeCategory === 'سائق'
                          ? 'Ligne / Bus'
                          : 'Poste / Mission'
                        : activeCategory === 'إداري'
                        ? 'المنصب / المهمة الإدارية'
                        : activeCategory === 'سائق'
                        ? 'خط السير / الحافلة'
                        : activeCategory === 'مساعدة'
                        ? 'المهمة / القسم أو الحافلة'
                        : activeCategory === 'عون خدمة'
                        ? 'المهمة ومجال العمل'
                        : 'المادة المدرسة'}
                    </th>
                    <th className="p-2.5">
                      {isFr
                        ? activeCategory === 'سائق'
                          ? 'Permis'
                          : 'Diplôme / Formation'
                        : activeCategory === 'سائق'
                        ? 'رخصة السياقة وصنفها'
                        : activeCategory === 'مساعدة'
                        ? 'الدبلوم / التكوين'
                        : activeCategory === 'عون خدمة'
                        ? 'التكوين / التأهيل'
                        : 'الشهادة المحصل عليها'}
                    </th>
                    <th className="p-2.5">
                      {isFr
                        ? activeCategory === 'أستاذ' || activeCategory === 'إداري'
                          ? 'PPR / CIN'
                          : 'CIN / CNSS'
                        : activeCategory === 'أستاذ' || activeCategory === 'إداري'
                        ? 'رقم التأجير / CIN'
                        : 'CIN / الضمان (CNSS)'}
                    </th>
                    <th className="p-2.5">{isFr ? "Date d'embauche" : 'تاريخ الالتحاق'}</th>
                    <th className="p-2.5">
                      {isFr
                        ? 'Téléphone'
                        : activeCategory === 'أستاذ' || activeCategory === 'إداري'
                        ? 'الهاتف والإيميل'
                        : 'الهاتف'}
                    </th>
                    <th className="p-2.5">{isFr ? 'Contrat' : 'العقد'}</th>
                    <th className="p-2.5 text-center">{isFr ? 'Actions' : 'إجراءات'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((m) => {
                    const isSelected = activeMember?.id === m.id;
                    const initials = m.fullName
                      .replace(/^(ذ\.|ذة\.|السيد|السيدة)\s*/g, '')
                      .trim()
                      .slice(0, 2);

                    return (
                      <tr
                        key={m.id}
                        onClick={() => setSelectedStaffId(m.id)}
                        className={`border-b border-slate-200 cursor-pointer transition-colors ${isSelected ? 'bg-amber-100' : 'hover:bg-sky-50'
                          }`}
                      >
                        {(onDeleteStaff || onDeleteStaffs) && (
                          <td className="p-2.5 w-8" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={selectedIds.has(m.id)}
                              onChange={(e) => {
                                const next = new Set(selectedIds);
                                if (e.target.checked) {
                                  next.add(m.id);
                                } else {
                                  next.delete(m.id);
                                }
                                setSelectedIds(next);
                              }}
                              className="accent-[#a4463f] w-4 h-4 cursor-pointer"
                            />
                          </td>
                        )}
                        <td className="p-2.5">
                          <div className="flex items-center gap-2">
                            {m.photo ? (
                              <img
                                src={m.photo}
                                alt={m.fullName}
                                className="w-8 h-8 rounded object-cover border border-slate-300 shrink-0"
                              />
                            ) : (
                              <div className="w-8 h-8 rounded bg-slate-200 text-slate-700 font-extrabold text-[11px] flex items-center justify-center border border-slate-300 shrink-0">
                                {initials || (isFr ? 'P' : 'مو')}
                              </div>
                            )}
                            <div>
                              <div className="font-bold text-slate-900">{m.fullName}</div>
                              {activeCategory !== 'أستاذ' && activeCategory !== 'إداري' && m.address && (
                                <div className="text-[11px] text-slate-500">{m.address}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="p-2.5">
                          <div className="font-semibold text-slate-800">{m.subjectOrDept}</div>
                        </td>
                        <td className="p-2.5">
                          <div className="text-xs text-slate-700 font-medium">{m.degree || '—'}</div>
                        </td>
                        <td className="p-2.5 font-mono tabular-nums text-xs">
                          {activeCategory === 'أستاذ' || activeCategory === 'إداري' ? (
                            <>
                              <div className="text-blue-800 font-semibold">{m.ppr}</div>
                              {m.cin && <div className="text-[11px] text-slate-500">CIN: {m.cin}</div>}
                            </>
                          ) : (
                            <>
                              <div className="text-blue-800 font-semibold">{m.cin || m.ppr || '—'}</div>
                              {m.cnss && <div className="text-[11px] text-slate-600">CNSS: {m.cnss}</div>}
                            </>
                          )}
                        </td>
                        <td className="p-2.5 font-mono tabular-nums text-xs font-semibold text-emerald-800">
                          {m.hireDate || '—'}
                        </td>
                        <td className="p-2.5 tabular-nums">
                          <div className="font-semibold">{m.phone}</div>
                          {(activeCategory === 'أستاذ' || activeCategory === 'إداري') && m.email && (
                            <div dir="ltr" className={`text-[11px] text-blue-700 ${isFr ? 'text-left' : 'text-right'}`}>
                              {m.email}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-xs font-bold text-slate-700">
                          {isFr
                            ? m.contractType === 'غير قار'
                              ? 'Non titulaire'
                              : m.contractType === 'بالساعات'
                              ? 'À la vacation'
                              : m.contractType === 'مؤقت'
                              ? 'Temporaire'
                              : 'Titulaire'
                            : m.contractType ?? 'قار'}
                        </td>
                        <td className="p-2.5" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingFromTable(m)}
                              className="p-1.5 rounded hover:bg-amber-100 text-amber-700 cursor-pointer"
                              title={isFr ? 'Modifier' : 'تعديل'}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            {onDeleteStaff && (
                              <button
                                type="button"
                                onClick={() => setStaffToDelete(m)}
                                className="p-1.5 rounded hover:bg-red-100 text-red-600 cursor-pointer"
                                title={isFr ? 'Supprimer' : 'حذف'}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-500">
                        {isFr
                          ? `Aucun personnel dans l'onglet «${activeTabLabel}» ne correspond à votre recherche.`
                          : `لا يوجد موظفون في تبويب «${activeTabLabel}» مطابقون لبحثك.`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Employee Detail Card */}
          <div ref={cardPrintRef} className="bg-white border border-slate-300 rounded-md p-4">
            {activeMember ? (
              <div className="space-y-3 text-sm">
                <div className="flex items-start justify-between gap-2 border-b pb-3">
                  <div className="flex items-center gap-3">
                    <div className="relative shrink-0">
                      {activeMember.photo ? (
                        <img
                          src={activeMember.photo}
                          alt={activeMember.fullName}
                          className="w-14 h-14 rounded object-cover border border-slate-300"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded bg-slate-100 text-slate-700 font-extrabold text-base flex items-center justify-center border border-slate-300">
                          {activeMember.fullName
                            .replace(/^(ذ\.|ذة\.|السيد|السيدة)\s*/g, '')
                            .trim()
                            .slice(0, 2)}
                        </div>
                      )}
                      <label
                        title={isFr ? 'Changer la photo' : 'تغيير الصورة'}
                        className="no-print mt-1 inline-flex items-center justify-center gap-1 w-14 py-0.5 bg-slate-50 hover:bg-blue-50 text-blue-700 border border-slate-300 rounded cursor-pointer text-[10px] font-bold"
                      >
                        <Camera className="w-3 h-3" />
                        <span>{isFr ? 'Photo' : 'صورة'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handlePhotoUpload(activeMember, e)}
                          className="hidden"
                        />
                      </label>
                    </div>
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900">
                        {activeMember.fullName}
                      </h3>
                      <div className="text-xs font-bold text-[#a4463f]">
                        {isFr
                          ? activeMember.category === 'أستاذ'
                            ? 'Enseignant'
                            : activeMember.category === 'إداري'
                            ? 'Administratif'
                            : activeMember.category === 'عون خدمة'
                            ? 'Agent de service'
                            : activeMember.category === 'سائق'
                            ? 'Chauffeur'
                            : 'Assistante'
                          : activeMember.category}{' '}
                        ·{' '}
                        {isFr
                          ? activeMember.contractType === 'غير قار'
                            ? 'Non titulaire'
                            : activeMember.contractType === 'بالساعات'
                            ? 'À la vacation'
                            : activeMember.contractType === 'مؤقت'
                            ? 'Temporaire'
                            : 'Titulaire'
                          : activeMember.contractType ?? 'قار'}
                      </div>
                      <div className="text-xs font-mono text-blue-800 mt-0.5">
                        {activeMember.category === 'أستاذ' || activeMember.category === 'إداري' ? (
                          <>
                            {activeMember.ppr}
                            {activeMember.cin ? ` / CIN: ${activeMember.cin}` : ''}
                            {activeMember.cnss ? ` / CNSS: ${activeMember.cnss}` : ''}
                          </>
                        ) : (
                          <>
                            {activeMember.cin ? `CIN: ${activeMember.cin}` : activeMember.ppr}
                            {activeMember.cnss ? ` / CNSS: ${activeMember.cnss}` : ''}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <UserCheck className="w-5 h-5 text-emerald-700 shrink-0" />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2 bg-slate-50 rounded border border-slate-200">
                    <span className="text-slate-500 block">
                      {isFr
                        ? 'Poste / Matière'
                        : activeMember.category === 'أستاذ'
                        ? 'المادة المدرسة'
                        : activeMember.category === 'إداري'
                        ? 'المنصب / المهمة الإدارية'
                        : activeMember.category === 'سائق'
                        ? 'خط السير / الحافلة'
                        : activeMember.category === 'مساعدة'
                        ? 'المهمة / القسم أو الحافلة'
                        : 'المهمة ومجال العمل'}
                    </span>
                    <span className="font-bold text-slate-900">{activeMember.subjectOrDept}</span>
                  </div>
                  <label className="p-2 bg-slate-50 rounded border border-slate-200 block">
                    <span className="text-slate-500 block">{isFr ? "Date d'embauche" : 'تاريخ الالتحاق بالمؤسسة'}</span>
                    <input
                      type="date"
                      value={activeMember.hireDate ?? ''}
                      onChange={(e) =>
                        onUpdateStaff({ ...activeMember, hireDate: e.target.value })
                      }
                      className="no-print mt-0.5 w-full bg-transparent font-bold tabular-nums text-slate-900 focus:outline-none"
                    />
                    <span className="hidden print:block mt-0.5 font-bold tabular-nums text-slate-900">
                      {activeMember.hireDate || '—'}
                    </span>
                  </label>
                </div>

                <div className="p-2.5 bg-amber-50/70 rounded border border-amber-200 text-xs">
                  <span className="text-amber-900 font-bold flex items-center gap-1 mb-0.5">
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>
                      {isFr
                        ? activeMember.category === 'سائق'
                          ? 'Permis de conduire'
                          : 'Diplôme / Formation'
                        : activeMember.category === 'سائق'
                        ? 'رخصة السياقة وصنفها'
                        : activeMember.category === 'مساعدة' || activeMember.category === 'عون خدمة'
                        ? 'الدبلوم / التكوين'
                        : 'الشهادة المحصل عليها'}
                    </span>
                  </span>
                  <span className="font-semibold text-slate-800">
                    {activeMember.degree || (isFr ? 'Non spécifié' : 'غير محددة')}
                  </span>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="block text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      <span>{isFr ? 'Téléphone' : 'الهاتف'}</span>
                    </span>
                    <input
                      type="text"
                      value={activeMember.phone}
                      onChange={(e) =>
                        onUpdateStaff({ ...activeMember, phone: e.target.value })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded tabular-nums"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>{isFr ? 'Adresse' : 'العنوان'}</span>
                    </span>
                    <input
                      type="text"
                      value={activeMember.address ?? ''}
                      onChange={(e) =>
                        onUpdateStaff({ ...activeMember, address: e.target.value })
                      }
                      placeholder={isFr ? "Saisir l'adresse..." : "أدخل العنوان..."}
                      className="mt-1 w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>{isFr ? 'Email' : 'الإيميل'}</span>
                    </span>
                    <input
                      type="email"
                      dir="ltr"
                      value={activeMember.email ?? ''}
                      onChange={(e) =>
                        onUpdateStaff({ ...activeMember, email: e.target.value })
                      }
                      placeholder="email@institution.ma"
                      className="mt-1 w-full px-2.5 py-1.5 text-sm border border-slate-300 rounded text-left"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t text-center">
                  <div className="p-2 bg-slate-50 border border-slate-200 rounded">
                    <div className="text-[11px] text-slate-600">{isFr ? 'Absences enregistrées' : 'حالات الغياب المسجلة'}</div>
                    <div className="font-extrabold tabular-nums text-slate-900">
                      {activeMemberAbsences.count}
                    </div>
                  </div>
                  <div className="p-2 bg-blue-50 border border-blue-200 rounded">
                    <div className="text-[11px] text-slate-600">{isFr ? "Total jours d'absence" : 'مجموع أيام الغياب'}</div>
                    <div className="font-extrabold tabular-nums text-blue-800">
                      {activeMemberAbsences.days} {isFr ? 'j' : 'يوم'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    printDocument({
                      element: cardPrintRef.current,
                      title: isFr
                        ? `Fiche_Employe_${activeMember.fullName}_${schoolInfo.institution}`
                        : `بطاقة_موظف_${activeMember.fullName}_${schoolInfo.institution}`,
                    })
                  }
                  className="no-print w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Imprimer la fiche employé' : 'طباعة بطاقة الموظف'}</span>
                </button>

                {/* Edit & Delete Actions */}
                <div className="flex items-center gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setShowEditModal(true)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded cursor-pointer"
                  >
                    <Edit className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Modifier' : 'تعديل البيانات'}</span>
                  </button>
                  {onDeleteStaff && (
                    <button
                      type="button"
                      onClick={() => setStaffToDelete(activeMember)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-300 rounded cursor-pointer"
                      title={isFr ? 'Supprimer cet employé' : 'حذف الموظف'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Supprimer' : 'حذف'}</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-12">
                <Search className="w-10 h-10 mb-2 opacity-40" />
                <p className="text-sm font-semibold">
                  {isFr
                    ? 'Sélectionnez un employé dans la liste pour afficher et modifier sa fiche.'
                    : 'اختر موظفاً من اللائحة لعرض وتعديل بطاقته المهنية'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Add Staff Modal */}
      {showAddModal && (
        <StaffFormModal
          defaultCategory={activeCategory}
          isFr={isFr}
          onSave={(newMember) => {
            onAddStaff?.(newMember);
            setShowAddModal(false);
            setSelectedStaffId(newMember.id);
            onNotify?.(isFr ? 'Nouvel employé ajouté' : 'تمت إضافة الموظف بنجاح');
          }}
          onClose={() => setShowAddModal(false)}
        />
      )}

      {/* Edit Staff Modal */}
      {showEditModal && activeMember && (
        <StaffFormModal
          initial={activeMember}
          defaultCategory={activeCategory}
          isFr={isFr}
          onSave={(updated) => {
            onUpdateStaff(updated);
            setShowEditModal(false);
            onNotify?.(isFr ? 'Fiche employé mise à jour' : 'تم تحديث بيانات الموظف بنجاح');
          }}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {/* Edit from Table Modal */}
      {editingFromTable && (
        <StaffFormModal
          initial={editingFromTable}
          defaultCategory={editingFromTable.category}
          isFr={isFr}
          onSave={(updated) => {
            onUpdateStaff(updated);
            setEditingFromTable(null);
            onNotify?.(isFr ? 'Fiche employé mise à jour' : 'تم تحديث بيانات الموظف بنجاح');
          }}
          onClose={() => setEditingFromTable(null)}
        />
      )}

      {/* Bulk Delete Confirmation Modal */}
      {showBulkDeleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-sm w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center gap-2 text-red-600 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>{isFr ? 'Confirmer la suppression groupée' : 'تأكيد الحذف الجماعي'}</span>
            </div>
            <p className="text-sm text-slate-700">
              {isFr
                ? `Êtes-vous sûr de vouloir supprimer définitivement ${selectedIds.size} employé(s) sélectionné(s) ?`
                : `هل أنت متأكد من رغبتك في حذف ${selectedIds.size} موظف(ة) محددين نهائياً؟`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowBulkDeleteConfirm(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 border rounded cursor-pointer"
              >
                {isFr ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const ids = Array.from(selectedIds);
                  if (onDeleteStaffs) {
                    onDeleteStaffs(ids);
                  } else if (onDeleteStaff) {
                    ids.forEach((id) => onDeleteStaff(id));
                  }
                  if (selectedStaffId && selectedIds.has(selectedStaffId)) {
                    setSelectedStaffId(null);
                  }
                  setSelectedIds(new Set());
                  setShowBulkDeleteConfirm(false);
                  onNotify?.(
                    isFr
                      ? `${ids.length} employé(s) supprimé(s)`
                      : `تم حذف ${ids.length} موظف(ة) بنجاح`,
                    'info'
                  );
                }}
                className="px-3 py-1.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
              >
                {isFr ? 'Supprimer' : 'نعم، حذف الكل'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {staffToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-sm w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center gap-2 text-red-600 font-bold">
              <AlertTriangle className="w-5 h-5" />
              <span>{isFr ? 'Confirmer la suppression' : 'تأكيد حذف الموظف'}</span>
            </div>
            <p className="text-sm text-slate-700">
              {isFr
                ? `Êtes-vous sûr de vouloir supprimer définitivement ${staffToDelete.fullName} (${staffToDelete.role}) ?`
                : `هل أنت متأكد من رغبتك في حذف الموظف(ة) ${staffToDelete.fullName} (${staffToDelete.role}) نهائياً؟`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setStaffToDelete(null)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 border rounded cursor-pointer"
              >
                {isFr ? 'Annuler' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStaff?.(staffToDelete.id);
                  if (selectedStaffId === staffToDelete.id) {
                    setSelectedStaffId(null);
                  }
                  setStaffToDelete(null);
                }}
                className="px-3 py-1.5 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer"
              >
                {isFr ? 'Supprimer' : 'نعم، حذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ModuleModal>
  );
};
