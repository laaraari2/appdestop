import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  Upload,
  Users,
  CheckCircle2,
  AlertTriangle,
  Briefcase,
} from 'lucide-react';
import type { SchoolInfo, StaffCategory, StaffMember, Student } from '../../types/school';
import {
  downloadMassarTemplate,
  downloadStaffTemplate,
  exportRowsToExcel,
  exportStaffToExcel,
  parseMassarWorkbook,
  parseStaffExcelFile,
} from '../../utils/excelUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface MassarImportModalProps {
  students: Student[];
  staffMembers?: StaffMember[];
  onImportStudents: (newStudents: Student[], mode: 'replace' | 'append' | 'merge') => void;
  onImportStaff?: (
    members: StaffMember[],
    mode: 'merge' | 'replace' | 'replace-category',
    targetCategory?: StaffCategory
  ) => void;
  onApplyDetectedSchoolInfo?: (patch: Partial<SchoolInfo>) => void;
  onResetDefault: () => void;
  onClose: () => void;
}

const STAFF_CAT_OPTIONS: Array<{
  category: StaffCategory;
  icon: string;
  label: string;
  labelFr: string;
  roleHeader: string;
  degreeHeader: string;
  idHeader: string;
}> = [
  {
    category: 'إداري',
    icon: '🏢',
    label: 'الإداريين (الإدارة)',
    labelFr: 'Administration',
    roleHeader: 'المنصب / المهمة الإدارية',
    degreeHeader: 'الشهادة المحصل عليها',
    idHeader: 'رقم التأجير / CIN',
  },
  {
    category: 'سائق',
    icon: '🚌',
    label: 'السائقين',
    labelFr: 'Chauffeurs',
    roleHeader: 'خط السير / الحافلة',
    degreeHeader: 'رخصة السياقة وصنفها',
    idHeader: 'CIN / CNSS',
  },
  {
    category: 'مساعدة',
    icon: '👩‍🏫',
    label: 'المساعدات',
    labelFr: 'Assistantes',
    roleHeader: 'المهمة / القسم أو الحافلة',
    degreeHeader: 'الدبلوم / التكوين',
    idHeader: 'CIN / CNSS',
  },
  {
    category: 'عون خدمة',
    icon: '🛠️',
    label: 'الأعوان',
    labelFr: 'Agents de service',
    roleHeader: 'المهمة ومجال العمل',
    degreeHeader: 'التكوين / التأهيل',
    idHeader: 'CIN / CNSS',
  },
  {
    category: 'أستاذ',
    icon: '👨‍🏫',
    label: 'الأساتذة',
    labelFr: 'Enseignants',
    roleHeader: 'المادة المدرسة',
    degreeHeader: 'الشهادة المحصل عليها',
    idHeader: 'رقم التأجير / CIN',
  },
];

export const MassarImportModal: React.FC<MassarImportModalProps> = ({
  students,
  staffMembers = [],
  onImportStudents,
  onImportStaff,
  onApplyDetectedSchoolInfo,
  onResetDefault,
  onClose,
}) => {
  const { language } = useLanguage();
  const isFr = language === 'fr';
  const [activeTab, setActiveTab] = useState<'students' | 'staff'>('students');

  // Student import states
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [preview, setPreview] = useState<Student[] | null>(null);
  const [detectedMeta, setDetectedMeta] = useState<Partial<SchoolInfo> | undefined>(undefined);
  const [detectedSheets, setDetectedSheets] = useState<string[]>([]);
  const [applyMetaOnImport, setApplyMetaOnImport] = useState(true);
  const [fileName, setFileName] = useState<string>('');
  const [importMode, setImportMode] = useState<'replace' | 'append' | 'merge'>('merge');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Staff import states
  const staffFileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedStaffCat, setSelectedStaffCat] = useState<StaffCategory>('إداري');
  const [forceStaffCat, setForceStaffCat] = useState<boolean>(true);
  const [staffPreview, setStaffPreview] = useState<StaffMember[] | null>(null);
  const [staffFileName, setStaffFileName] = useState<string>('');
  const [staffImportMode, setStaffImportMode] = useState<'merge' | 'replace-category'>('merge');
  const [staffErrorMsg, setStaffErrorMsg] = useState<string>('');
  const [staffSuccessMsg, setStaffSuccessMsg] = useState<string>('');
  const [isStaffLoading, setIsStaffLoading] = useState(false);

  const uniqueClasses = new Set(students.map((s) => s.className)).size;
  const activeStaffSpec =
    STAFF_CAT_OPTIONS.find((c) => c.category === selectedStaffCat) ?? STAFF_CAT_OPTIONS[0];
  const currentCatStaff = staffMembers.filter((m) => m.category === selectedStaffCat);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    setSuccessMsg('');
    setIsLoading(true);
    try {
      const parsed = await parseMassarWorkbook(file);
      if (parsed.students.length === 0) {
        setErrorMsg(
          isFr
            ? "Aucune ligne d'élève valide trouvée. Vérifiez la présence des colonnes (Code Massar, Nom, Prénom)."
            : 'لم يتم العثور على صفوف تلاميذ صالحة داخل الملف. تأكد من وجود أعمدة (الرمز/رقم مسار، النسب، الإسم).'
        );
        setPreview(null);
        setDetectedMeta(undefined);
        setDetectedSheets([]);
      } else {
        setPreview(parsed.students);
        setDetectedMeta(parsed.detectedSchoolInfo);
        setDetectedSheets(parsed.detectedSheets);
        setFileName(file.name);
      }
    } catch {
      setErrorMsg(
        isFr
          ? "Impossible de lire le fichier. Veuillez vous assurer qu'il s'agit d'un fichier Excel (.xlsx / .xls) ou CSV valide."
          : 'تعذر قراءة الملف. يرجى التأكد أنه ملف Excel (.xlsx / .xls) أو CSV سليم.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const confirmImport = () => {
    if (!preview || preview.length === 0) return;
    onImportStudents(preview, importMode);
    if (applyMetaOnImport && detectedMeta && onApplyDetectedSchoolInfo) {
      onApplyDetectedSchoolInfo(detectedMeta);
    }
    setSuccessMsg(
      isFr
        ? `Importation réussie de ${preview.length} élève(s) (${detectedSheets.length || 1} classe(s)/feuille(s)).`
        : `تم استيراد ${preview.length} تلميذ(ة) (${detectedSheets.length || 1} قسم/أوراق) بنجاح وتحديث إحصائيات اللوحة.`
    );
    setPreview(null);
    setDetectedMeta(undefined);
    setDetectedSheets([]);
  };

  const handleExportCurrent = () => {
    const rows = students.map((s, idx) => ({
      'ر.ت': idx + 1,
      'الرمز': s.massarCode,
      'النسب': s.lastName,
      'الإسم': s.firstName,
      'النوع': s.gender,
      'تاريخ الإزدياد': s.birthDate,
      'مكان الازدياد': s.birthPlace ?? '',
      'القسم': s.className,
      'المستوى': s.level,
      'الوضعية': s.status,
      'ولي الأمر': s.guardianName,
      'الهاتف': s.guardianPhone,
    }));
    exportRowsToExcel(rows, 'لوائح_التلاميذ', 'لوائح_تلاميذ_المؤسسة.xlsx');
  };

  const handleStaffFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setStaffErrorMsg('');
    setStaffSuccessMsg('');
    setIsStaffLoading(true);
    try {
      const parsed = await parseStaffExcelFile(file, selectedStaffCat, forceStaffCat);
      if (parsed.length === 0) {
        setStaffErrorMsg(
          isFr
            ? 'Aucune ligne valide trouvée dans le fichier Excel.'
            : 'لم يتم العثور على صفوف صالحة داخل الملف. تأكد من وجود عمود الاسم الكامل.'
        );
        setStaffPreview(null);
      } else {
        setStaffPreview(parsed);
        setStaffFileName(file.name);
      }
    } catch {
      setStaffErrorMsg(
        isFr
          ? 'Impossible de lire le fichier Excel du personnel.'
          : 'تعذر قراءة ملف الإكسيل. يرجى التأكد أنه ملف Excel (.xlsx / .xls) أو CSV سليم.'
      );
    } finally {
      setIsStaffLoading(false);
      e.target.value = '';
    }
  };

  const confirmStaffImport = () => {
    if (!staffPreview || staffPreview.length === 0 || !onImportStaff) return;
    onImportStaff(staffPreview, staffImportMode, selectedStaffCat);
    setStaffSuccessMsg(
      isFr
        ? `${staffPreview.length} membre(s) importé(s) dans la catégorie «${activeStaffSpec.labelFr}».`
        : `تم استيراد وحفظ ${staffPreview.length} موظف(ة) في فئة «${activeStaffSpec.label}» بنجاح.`
    );
    setStaffPreview(null);
  };

  return (
    <ModuleModal
      title={language === 'fr' ? 'Importation des listes (Élèves & Personnel)' : 'تحميل واستيراد اللوائح (التلاميذ والموظفون)'}
      subtitle={
        language === 'fr'
          ? 'Import des listes Massar et des listes du personnel (Administration, Chauffeurs, Assistantes, Agents, Enseignants)'
          : 'استيراد لوائح تلاميذ مسار ولوائح الإداريين، السائقين، المساعدات، الأعوان، والأساتذة من Excel'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Top Mode Tabs: Students vs Staff */}
        {onImportStaff && (
          <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-300 rounded-md p-2">
            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold rounded cursor-pointer transition ${
                activeTab === 'students'
                  ? 'bg-sky-700 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{isFr ? `Listes Élèves Massar (${students.length})` : `لوائح التلاميذ - مسار (${students.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-extrabold rounded cursor-pointer transition ${
                activeTab === 'staff'
                  ? 'bg-[#a4463f] text-white shadow-sm'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>
                {isFr
                  ? `Personnel : Admin, Chauffeurs, Agents... (${staffMembers.length})`
                  : `لوائح الموظفين: الإداريون، السائقون، المساعدات، الأعوان، الأساتذة (${staffMembers.length})`}
              </span>
            </button>
          </div>
        )}

        {activeTab === 'students' && (
          <div className="space-y-5">
            {/* Current Database Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white border border-slate-300 rounded-md p-4">
              <div>
                <div className="text-xs text-slate-500">{isFr ? 'Total élèves chargés actuellement' : 'مجموع التلاميذ المحملين حالياً'}</div>
                <div className="text-2xl font-extrabold text-red-700 tabular-nums mt-0.5">{students.length}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{isFr ? 'Nombre de classes chargées' : 'عدد الأقسام المحملة'}</div>
                <div className="text-2xl font-extrabold text-blue-800 tabular-nums mt-0.5">{uniqueClasses}</div>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={downloadMassarTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>{isFr ? 'Modèle Excel Massar' : 'تحميل نموذج مسار Excel'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCurrent}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{isFr ? 'Exporter la liste actuelle' : 'تصدير اللائحة الحالية'}</span>
                </button>
              </div>
            </div>

            {/* Upload Zone */}
            <div className="bg-white border-2 border-dashed border-sky-400 rounded-lg p-6 text-center">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="mx-auto w-12 h-12 rounded-full bg-sky-100 text-sky-700 flex items-center justify-center mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {isFr ? 'Sélectionner le fichier des listes (format officiel Massar ou Excel/CSV)' : 'اختر ملف لوائح التلاميذ (الصيغة الرسمية لمسار أو Excel/CSV)'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl mx-auto">
                {isFr
                  ? "L'application prend directement en charge les listes officielles multi-feuilles de Massar (en-tête académie, établissement, niveau, classe et tableau : Code, Nom, Prénom, Genre, Date et Lieu de naissance)."
                  : 'يدعم التطبيق مباشرة ملفات لوائح التلاميذ الرسمية لمسار بجميع أوراق الأقسام (ترويسة الأكاديمية، المؤسسة، المستوى، القسم، وجدول: الرمز، النسب، الإسم، النوع، تاريخ الإزدياد، مكان الازدياد).'}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-sky-700 hover:bg-sky-800 text-white rounded-md shadow cursor-pointer disabled:opacity-60"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{isLoading ? (isFr ? 'Lecture du fichier...' : 'جاري قراءة الملف...') : (isFr ? 'Choisir un fichier' : 'اختيار ملف من الحاسوب')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetDefault();
                    setPreview(null);
                    setErrorMsg('');
                    setSuccessMsg(isFr ? 'Données par défaut restaurées (23 classes / 681 élèves).' : 'تمت استعادة البيانات الافتراضية (23 قسماً / 681 تلميذاً).');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded-md cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{isFr ? 'Restaurer par défaut (23 classes / 681 élèves)' : 'استعادة البيانات الافتراضية (23 قسماً / 681 تلميذاً)'}</span>
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-300 text-red-800 rounded text-sm font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Preview Table before applying */}
            {preview && (
              <div className="bg-white border border-slate-300 rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-sky-700" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {isFr ? `Aperçu du fichier : ${fileName} (${preview.length} élève(s))` : `معاينة الملف: ${fileName} (${preview.length} تلميذ/ة)`}
                      </div>
                      <div className="text-xs text-slate-500">
                        {isFr ? `Classes détectées (${new Set(preview.map((s) => s.className)).size}) : ` : `الأقسام المكتشفة (${new Set(preview.map((s) => s.className)).size}): `}{' '}
                        {detectedSheets.slice(0, 6).join(', ')}
                        {detectedSheets.length > 6 ? '...' : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 cursor-pointer">
                      <input
                        type="radio"
                        name="importMode"
                        checked={importMode === 'merge'}
                        onChange={() => setImportMode('merge')}
                      />
                      <span>{isFr ? 'Fusion intelligente (Mise à jour + Nouveaux)' : 'دمج ذكي (تحديث القدامى + إضافة الجدد)'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="importMode"
                        checked={importMode === 'replace'}
                        onChange={() => setImportMode('replace')}
                      />
                      <span>{isFr ? 'Remplacer les listes actuelles' : 'تعويض اللوائح الحالية'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="importMode"
                        checked={importMode === 'append'}
                        onChange={() => setImportMode('append')}
                      />
                      <span>{isFr ? 'Ajouter aux listes actuelles' : 'إضافة إلى اللوائح الحالية'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={confirmImport}
                      className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                    >
                      {isFr ? 'Valider et enregistrer' : 'اعتماد وحفظ اللوائح'}
                    </button>
                  </div>
                </div>

                {detectedMeta && (
                  <div className="bg-sky-50 border border-sky-200 rounded p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="text-sky-950 font-semibold">
                      {isFr ? 'En-tête détecté : ' : 'بيانات الترويسة المكتشفة: '}{' '}
                      {[
                        detectedMeta.institution,
                        detectedMeta.directorate,
                        detectedMeta.academy,
                        detectedMeta.academicYear,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>
                    {onApplyDetectedSchoolInfo && (
                      <label className="inline-flex items-center gap-1.5 font-bold text-sky-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={applyMetaOnImport}
                          onChange={(e) => setApplyMetaOnImport(e.target.checked)}
                        />
                        <span>{isFr ? "Mettre à jour les infos d'établissement" : 'تحديث بيانات المؤسسة والموسم من الملف'}</span>
                      </label>
                    )}
                  </div>
                )}

                <div className="overflow-x-auto max-h-60 border border-slate-200 rounded">
                  <table className="w-full text-xs text-right">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0">
                      <tr>
                        <th className="p-2 border-b">{isFr ? 'Code Massar' : 'الرمز / مسار'}</th>
                        <th className="p-2 border-b">{isFr ? 'Nom' : 'النسب'}</th>
                        <th className="p-2 border-b">{isFr ? 'Prénom' : 'الإسم'}</th>
                        <th className="p-2 border-b">{isFr ? 'Genre' : 'النوع'}</th>
                        <th className="p-2 border-b">{isFr ? 'Classe' : 'القسم'}</th>
                        <th className="p-2 border-b">{isFr ? 'Niveau' : 'المستوى'}</th>
                        <th className="p-2 border-b">{isFr ? 'Date naiss.' : 'تاريخ الإزدياد'}</th>
                        <th className="p-2 border-b">{isFr ? 'Lieu naiss.' : 'مكان الازدياد'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.slice(0, 20).map((st) => (
                        <tr key={st.id} className="border-b hover:bg-slate-50">
                          <td className="p-2 font-mono tabular-nums">{st.massarCode}</td>
                          <td className="p-2 font-semibold">{st.lastName}</td>
                          <td className="p-2">{st.firstName}</td>
                          <td className="p-2">{st.gender}</td>
                          <td className="p-2 font-semibold text-blue-900">{st.className}</td>
                          <td className="p-2 text-slate-600">{st.level}</td>
                          <td className="p-2 tabular-nums">{st.birthDate}</td>
                          <td className="p-2">{st.birthPlace ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'staff' && onImportStaff && (
          <div className="space-y-4">
            {/* Select Staff Category */}
            <div className="bg-white border border-slate-300 rounded-md p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                  {isFr ? '1. Choisir la catégorie à importer :' : '1. اختر فئة الموظفين المراد استيرادها:'}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => downloadStaffTemplate(selectedStaffCat)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isFr ? `Modèle ${activeStaffSpec.labelFr}` : `تحميل نموذج ${activeStaffSpec.label} (Excel)`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => exportStaffToExcel(currentCatStaff, selectedStaffCat)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Exporter la catégorie' : `تصدير ${activeStaffSpec.label} (${currentCatStaff.length})`}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {STAFF_CAT_OPTIONS.map((opt) => {
                  const isSelected = selectedStaffCat === opt.category;
                  const count = staffMembers.filter((m) => m.category === opt.category).length;
                  return (
                    <button
                      key={opt.category}
                      type="button"
                      onClick={() => {
                        setSelectedStaffCat(opt.category);
                        setStaffPreview(null);
                        setStaffErrorMsg('');
                        setStaffSuccessMsg('');
                      }}
                      className={`p-2.5 rounded-md border text-xs font-extrabold flex items-center justify-between cursor-pointer transition ${
                        isSelected
                          ? 'bg-[#a4463f] text-white border-[#7e2822] shadow-sm'
                          : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <span>
                        {opt.icon} {isFr ? opt.labelFr : opt.label}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 text-[11px] rounded tabular-nums ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Staff Excel Upload Zone */}
            <div className="bg-white border-2 border-dashed border-[#a4463f]/60 rounded-lg p-6 text-center">
              <input
                ref={staffFileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleStaffFileChange}
                className="hidden"
              />
              <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mb-3">
                <Upload className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                {isFr
                  ? `2. Importer le fichier Excel (${activeStaffSpec.labelFr})`
                  : `2. اختر ملف إكسيل لاستيراد لائحة: ${activeStaffSpec.icon} ${activeStaffSpec.label}`}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl mx-auto">
                {isFr
                  ? `Colonnes reconnues : Nom complet, ${activeStaffSpec.roleHeader}, ${activeStaffSpec.degreeHeader}, ${activeStaffSpec.idHeader}, Date d'embauche, Téléphone, Contrat.`
                  : `الأعمدة المدعومة تلقائياً: الاسم الكامل · ${activeStaffSpec.roleHeader} · ${activeStaffSpec.degreeHeader} · ${activeStaffSpec.idHeader} · تاريخ الالتحاق · الهاتف · نوع العقد.`}
              </p>

              <div className="mt-3 flex justify-center">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={forceStaffCat}
                    onChange={(e) => setForceStaffCat(e.target.checked)}
                    className="accent-[#a4463f]"
                  />
                  <span>
                    {isFr
                      ? `Assigner automatiquement la catégorie «${activeStaffSpec.labelFr}» à toutes les lignes`
                      : `اعتماد فئة «${activeStaffSpec.label}» تلقائياً لجميع صفوف هذا الملف`}
                  </span>
                </label>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => staffFileInputRef.current?.click()}
                  disabled={isStaffLoading}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold bg-[#a4463f] hover:bg-[#8a352f] text-white rounded-md shadow cursor-pointer disabled:opacity-60"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>
                    {isStaffLoading
                      ? isFr
                        ? 'Lecture du fichier...'
                        : 'جاري قراءة الملف...'
                      : isFr
                      ? `Choisir un fichier Excel (${activeStaffSpec.labelFr})`
                      : `اختيار ملف إكسيل لـ ${activeStaffSpec.label}`}
                  </span>
                </button>
              </div>
            </div>

            {staffErrorMsg && (
              <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-300 text-red-800 rounded text-sm font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{staffErrorMsg}</span>
              </div>
            )}

            {staffSuccessMsg && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 rounded text-sm font-semibold">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{staffSuccessMsg}</span>
              </div>
            )}

            {/* Preview Table for Staff */}
            {staffPreview && (
              <div className="bg-white border border-slate-300 rounded-md p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-[#a4463f]" />
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        {isFr
                          ? `Aperçu : ${staffFileName} (${staffPreview.length} membre(s))`
                          : `معاينة الملف: ${staffFileName} (${staffPreview.length} موظف/ة)`}
                      </div>
                      <div className="text-xs text-slate-500">
                        {isFr ? 'Catégorie cible :' : 'الفئة المختارة:'} {activeStaffSpec.label}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900 cursor-pointer">
                      <input
                        type="radio"
                        name="staffImportMode"
                        checked={staffImportMode === 'merge'}
                        onChange={() => setStaffImportMode('merge')}
                      />
                      <span>{isFr ? 'Fusion intelligente (Recommandé)' : 'دمج ذكي (تحديث القدامى + إضافة الجدد)'}</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="radio"
                        name="staffImportMode"
                        checked={staffImportMode === 'replace-category'}
                        onChange={() => setStaffImportMode('replace-category')}
                      />
                      <span>
                        {isFr
                          ? `Remplacer uniquement «${activeStaffSpec.labelFr}»`
                          : `تعويض فئة ${activeStaffSpec.label} فقط`}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={confirmStaffImport}
                      className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                    >
                      {isFr ? 'Valider et enregistrer' : 'اعتماد وحفظ اللائحة'}
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto max-h-60 border border-slate-200 rounded">
                  <table className="w-full text-xs text-right">
                    <thead className="bg-slate-100 text-slate-700 sticky top-0">
                      <tr>
                        <th className="p-2 border-b">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                        <th className="p-2 border-b">{isFr ? 'Catégorie' : 'الفئة'}</th>
                        <th className="p-2 border-b">{activeStaffSpec.roleHeader}</th>
                        <th className="p-2 border-b">{activeStaffSpec.degreeHeader}</th>
                        <th className="p-2 border-b">{activeStaffSpec.idHeader}</th>
                        <th className="p-2 border-b">{isFr ? "Date d'embauche" : 'تاريخ الالتحاق'}</th>
                        <th className="p-2 border-b">{isFr ? 'Téléphone' : 'الهاتف'}</th>
                        <th className="p-2 border-b">{isFr ? 'Contrat' : 'العقد'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {staffPreview.slice(0, 30).map((m) => (
                        <tr key={m.id} className="border-b hover:bg-slate-50">
                          <td className="p-2 font-bold text-slate-900">{m.fullName}</td>
                          <td className="p-2 text-xs font-semibold text-[#a4463f]">{m.category}</td>
                          <td className="p-2 font-semibold">{m.subjectOrDept}</td>
                          <td className="p-2 text-slate-600">{m.degree || '—'}</td>
                          <td className="p-2 font-mono tabular-nums">
                            {m.category === 'أستاذ' || m.category === 'إداري'
                              ? [m.ppr, m.cin].filter(Boolean).join(' / ')
                              : [m.cin, m.cnss ? `CNSS:${m.cnss}` : ''].filter(Boolean).join(' / ') || m.ppr}
                          </td>
                          <td className="p-2 tabular-nums">{m.hireDate || '—'}</td>
                          <td className="p-2 tabular-nums">{m.phone}</td>
                          <td className="p-2">{m.contractType ?? 'قار'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
