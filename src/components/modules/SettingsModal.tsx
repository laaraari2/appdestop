import React, { useMemo, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  Check,
  Copy,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderOpen,
  GraduationCap,
  KeyRound,
  Laptop,
  Mail,
  MapPin,
  Network,
  Plus,
  RotateCcw,
  Save,
  Server,
  ShieldCheck,
  Sliders,
  Smartphone,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { generateQRCodeDataURL } from '../../utils/qrcode';
import type {
  AppSettings,
  AppUser,
  CalendarEvent,
  CouncilMeeting,
  CouncilMember,
  EducationalClub,
  EntryPermission,
  FileRequest,
  FileTransfer,
  HomeworkTrackingItem,
  LicenseStatus,
  LicenseState,
  MonthlyAbsenceStore,
  SchoolInfo,
  SchoolProjectData,
  StaffAbsenceRecord,
  StaffCategory,
  StaffMember,
  Student,
  UserRole,
} from '../../types/school';
import {
  exportDeviceLockedVaultFile,
  getEncryptedVaultStatus,
  importDeviceLockedVaultFile,
} from '../../services/cryptoVault';
import {
  isElectronApp,
  openAppDataFolder,
  createDesktopBackup,
  getSqliteDatabaseStats,
  backupSqliteDatabase,
  getAppStoragePaths,
} from '../../services/dataStorageService';
import {
  getDaysRemaining,
  PLAN_LABELS,
} from '../../services/licenseService';
import {
  downloadStaffTemplate,
  exportRowsToExcel,
  exportStaffToExcel,
  parseStaffExcelFile,
  resizeStaffPhotoFile,
} from '../../utils/excelUtils';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from '../../utils/moroccanEmblem';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

export interface SchoolBackupBundle {
  version: string;
  exportedAt: string;
  schoolInfo: SchoolInfo;
  appSettings: AppSettings;
  students: Student[];
  staffMembers: StaffMember[];
  staffAbsences: StaffAbsenceRecord[];
  calendarEvents: CalendarEvent[];
  educationalClubs: EducationalClub[];
  councilMembers: CouncilMember[];
  councilMeetings: CouncilMeeting[];
  fileRequests: FileRequest[];
  fileTransfers: FileTransfer[];
  entryPermissions: EntryPermission[];
  homeworkTracking: HomeworkTrackingItem[];
  schoolProject?: SchoolProjectData;
  monthlyAbsence?: MonthlyAbsenceStore;
}

interface SettingsModalProps {
  schoolInfo: SchoolInfo;
  appSettings: AppSettings;
  staffMembers: StaffMember[];
  appUsers: AppUser[];
  currentUserId: string;
  licenseState: LicenseState;
  onOpenActivationModal?: () => void;
  backupData: Omit<SchoolBackupBundle, 'version' | 'exportedAt'>;
  onSaveSchoolInfo: (info: SchoolInfo) => void;
  onSaveAppSettings: (settings: AppSettings) => void;
  onAddStaff: (member: StaffMember) => void;
  onUpdateStaff: (member: StaffMember) => void;
  onDeleteStaff: (id: string) => void;
  onImportStaff: (
    members: StaffMember[],
    mode: 'merge' | 'replace' | 'replace-category',
    targetCategory?: StaffCategory
  ) => void;
  onSwitchUser: (userId: string) => void;
  onAddUser: (user: AppUser) => void;
  onUpdateUser?: (user: AppUser) => void;
  onDeleteUser: (userId: string) => void;
  onUpdateLicense: (next: LicenseState) => void;
  onRestoreBackup: (bundle: Partial<SchoolBackupBundle>) => void;
  onResetCalendar: () => void;
  onResetCouncils: () => void;
  onResetAll: () => void;
  onClearAllData?: () => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

const STAFF_CATEGORIES: StaffCategory[] = ['أستاذ', 'إداري', 'سائق', 'مساعدة', 'عون خدمة'];

const STAFF_IMPORT_SPECS: Array<{
  category: StaffCategory;
  icon: string;
  label: string;
  cardBorder: string;
  btnBg: string;
}> = [
  {
    category: 'إداري',
    icon: '🏢',
    label: 'الإداريين',
    cardBorder: 'border-blue-300 bg-blue-50/60',
    btnBg: 'bg-blue-600 hover:bg-blue-700',
  },
  {
    category: 'سائق',
    icon: '🚌',
    label: 'السائقين',
    cardBorder: 'border-amber-300 bg-amber-50/60',
    btnBg: 'bg-amber-600 hover:bg-amber-700',
  },
  {
    category: 'مساعدة',
    icon: '👩‍🏫',
    label: 'المساعدات',
    cardBorder: 'border-purple-300 bg-purple-50/60',
    btnBg: 'bg-purple-600 hover:bg-purple-700',
  },
  {
    category: 'عون خدمة',
    icon: '🛠️',
    label: 'الأعوان',
    cardBorder: 'border-teal-300 bg-teal-50/60',
    btnBg: 'bg-teal-600 hover:bg-teal-700',
  },
  {
    category: 'أستاذ',
    icon: '👨‍🏫',
    label: 'الأساتذة',
    cardBorder: 'border-slate-300 bg-slate-50',
    btnBg: 'bg-slate-700 hover:bg-slate-800',
  },
];

const LICENSE_STATUS_LABELS: Record<LicenseStatus, string> = {
  unactivated: 'غير مفعّل',
  active: 'نشط',
  trial: 'نشط (مفعّل)',
  expired: 'منتهٍ',
  not_started: 'لم يبدأ بعد',
  legacy_grace: 'فترة انتقالية',
  device_mismatch: 'الجهاز غير مطابق',
  invalid: 'ملف غير صالح',
  clock_tampered: 'تراجع زمني مرصود',
  unconfigured: 'إعداد التوقيع مطلوب',
  unavailable: 'تعذر التحقق',
};

export const SettingsModule: React.FC<SettingsModalProps> = ({
  schoolInfo,
  appSettings,
  staffMembers,
  appUsers,
  currentUserId,
  licenseState,
  onOpenActivationModal,
  backupData,
  onSaveSchoolInfo,
  onSaveAppSettings,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onImportStaff,
  onSwitchUser,
  onAddUser,
  onUpdateUser,
  onDeleteUser,
  onUpdateLicense,
  onRestoreBackup,
  onResetCalendar,
  onResetCouncils,
  onResetAll,
  onClearAllData,
  onNotify,
  onClose,
}) => {
  const isPrivate = (schoolInfo.institutionType ?? 'خصوصي') !== 'عمومي';
  const { language, setLanguage, t } = useLanguage();
  const isFr = language === 'fr';
  const [activeTab, setActiveTab] = useState<
    'institution' | 'staff' | 'rules' | 'backup' | 'security' | 'network'
  >('institution');

  // User editing & class permissions
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    (backupData?.students || []).forEach((s) => {
      if (s.className && s.className.trim()) {
        set.add(s.className.trim());
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  }, [backupData?.students]);

  // LAN State
  const [lanConfigState, setLanConfigState] = useState<{
    mode: 'standalone' | 'server' | 'client';
    serverHost: string;
    port: number;
    localIp: string;
    isRunning: boolean;
  }>({
    mode: 'standalone',
    serverHost: '',
    port: 4545,
    localIp: '127.0.0.1',
    isRunning: false,
  });
  const [lanLoading, setLanLoading] = useState(false);
  const [lanTestFeedback, setLanTestFeedback] = useState<string | null>(null);
  const [settingsQrImage, setSettingsQrImage] = useState<string>('');

  React.useEffect(() => {
    if (window.mouainDesktop?.lanGetConfig) {
      window.mouainDesktop.lanGetConfig().then((cfg) => {
        if (cfg) setLanConfigState(cfg);
      }).catch(() => {});
    }
  }, [activeTab]);

  // Generate QR for settings whenever lanConfigState changes
  React.useEffect(() => {
    if (lanConfigState.isRunning && lanConfigState.localIp && lanConfigState.localIp !== '127.0.0.1') {
      const url = `http://${lanConfigState.localIp}:${lanConfigState.port}`;
      generateQRCodeDataURL(url, 200).then((img) => {
        if (img) setSettingsQrImage(img);
      });
    }
  }, [lanConfigState.isRunning, lanConfigState.localIp, lanConfigState.port]);

  // Tab 1: Institution form draft
  const [infoDraft, setInfoDraft] = useState<SchoolInfo>({
    ...schoolInfo,
    directorName: schoolInfo.directorName ?? '',
    supervisorName: schoolInfo.supervisorName ?? '',
    city: schoolInfo.city ?? '',
    institutionType: schoolInfo.institutionType ?? 'خصوصي',
    founderName: schoolInfo.founderName ?? '',
    authorizationNumber: schoolInfo.authorizationNumber ?? '',
    logo: schoolInfo.logo ?? '',
  });
  const schoolLogoInputRef = useRef<HTMLInputElement>(null);

  // Tab 2: Staff directory management
  const [staffSearch, setStaffSearch] = useState('');
  const [staffCatFilter, setStaffCatFilter] = useState<'الكل' | StaffCategory>('الكل');
  const [newName, setNewName] = useState('');
  const [newCat, setNewCat] = useState<StaffCategory>('أستاذ');
  const [newCin, setNewCin] = useState('');
  const [newCnss, setNewCnss] = useState('');
  const [newContract, setNewContract] = useState<NonNullable<StaffMember['contractType']>>('قار');
  const [newDept, setNewDept] = useState('');
  const [newDegree, setNewDegree] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newHireDate, setNewHireDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [newPhoto, setNewPhoto] = useState('');
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffEditDraft, setStaffEditDraft] = useState<StaffMember | null>(null);
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(null);
  const staffExcelRef = useRef<HTMLInputElement>(null);
  const newPhotoInputRef = useRef<HTMLInputElement>(null);

  // Tab 3: Rules draft
  const [settingsDraft, setSettingsDraft] = useState<AppSettings>({ ...appSettings });

  // Tab 4: Backup & reset state
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [vaultMsg, setVaultMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mbakInputRef = useRef<HTMLInputElement>(null);

  // Tab 5: Licensing & Multi-user Roles
  const [licenseFeedback, setLicenseFeedback] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('الحارس العام');
  const [newUserPin, setNewUserPin] = useState('0000');
  const [sqliteStats, setSqliteStats] = useState<any>(null);
  const [appPathsInfo, setAppPathsInfo] = useState<any>(null);

  React.useEffect(() => {
    if (activeTab === 'backup' && isElectronApp()) {
      void getSqliteDatabaseStats().then((stats) => {
        if (stats) setSqliteStats(stats);
      });
      void getAppStoragePaths().then((paths) => {
        if (paths) setAppPathsInfo(paths);
      });
    }
  }, [activeTab]);

  const vaultStatus = useMemo(() => getEncryptedVaultStatus(), [staffMembers, backupData.students]);
  const daysRemaining = useMemo(() => getDaysRemaining(licenseState), [licenseState]);
  const [showDevPinModal, setShowDevPinModal] = useState(false);
  const [devPinInput, setDevPinInput] = useState('');
  const [devPinError, setDevPinError] = useState(false);
  const [devUnlocked, setDevUnlocked] = useState(false);

  const filteredStaff = useMemo(() => {
    const q = staffSearch.trim().toLowerCase();
    return staffMembers
      .filter((m) => (staffCatFilter === 'الكل' ? true : m.category === staffCatFilter))
      .filter((m) => {
        if (!q) return true;
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.ppr.toLowerCase().includes(q) ||
          (m.cin ?? '').toLowerCase().includes(q) ||
          (m.cnss ?? '').toLowerCase().includes(q) ||
          m.subjectOrDept.toLowerCase().includes(q) ||
          (m.degree ?? '').toLowerCase().includes(q) ||
          (m.address ?? '').toLowerCase().includes(q) ||
          (m.email ?? '').toLowerCase().includes(q)
        );
      });
  }, [staffMembers, staffCatFilter, staffSearch]);

  const handleSaveInfoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const updatedInfo: SchoolInfo = {
      ...infoDraft,
      academy: (infoDraft.academy || '').trim() || (schoolInfo.academy || 'الدار البيضاء - سطات'),
      directorate: (infoDraft.directorate || '').trim() || (schoolInfo.directorate || 'إقليم: الرباط'),
      institution: (infoDraft.institution || '').trim() || (schoolInfo.institution || ''),
      academicYear: (infoDraft.academicYear || '').trim() || (schoolInfo.academicYear || '2025/2026'),
      otherAppsUrl: (infoDraft.otherAppsUrl || '').trim() || (schoolInfo.otherAppsUrl || ''),
      directorName: (infoDraft.directorName || '').trim(),
      supervisorName: (infoDraft.supervisorName || '').trim(),
      city: (infoDraft.city || '').trim() || 'الرباط',
      institutionType: infoDraft.institutionType ?? 'خصوصي',
      founderName: (infoDraft.founderName || '').trim(),
      authorizationNumber: (infoDraft.authorizationNumber || '').trim(),
      logo: infoDraft.logo || '',
    };

    // 1. Direct save into SQLite database with active language scoping
    if (typeof window !== 'undefined' && window.mouainDesktop?.sqliteSaveSchoolSettings) {
      try {
        await window.mouainDesktop.sqliteSaveSchoolSettings(updatedInfo, language);
      } catch (sqlErr) {
        console.warn('[SQLite] Error saving school settings:', sqlErr);
      }
    }

    // 2. Direct save into Electron disk store via setItem (always allowed for school info & app settings)
    if (typeof window !== 'undefined' && window.mouainDesktop?.setItem) {
      try {
        await window.mouainDesktop.setItem('mouain_school_info_v1', updatedInfo);
      } catch (diskErr) {
        console.warn('[Disk] Error saving school info to disk:', diskErr);
      }
    }

    // 3. Save into localStorage immediately (so loadFromStorage picks it up even without disk sync)
    try {
      localStorage.setItem('mouain_school_info_v1', JSON.stringify(updatedInfo));
    } catch {}

    // 4. Update React state
    onSaveSchoolInfo(updatedInfo);
    onNotify?.('تم حفظ إعدادات المؤسسة والوثائق الإدارية بنجاح', 'success');
  };

  const handlePickNewPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeStaffPhotoFile(file);
      setNewPhoto(dataUrl);
    } catch {
      onNotify?.('تعذر قراءة الصورة المختارة.', 'info');
    } finally {
      if (newPhotoInputRef.current) newPhotoInputRef.current.value = '';
    }
  };

  const handlePickRowPhoto = async (
    member: StaffMember,
    e: React.ChangeEvent<HTMLInputElement>,
    isEditDraft: boolean
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeStaffPhotoFile(file);
      if (isEditDraft && staffEditDraft) {
        setStaffEditDraft({ ...staffEditDraft, photo: dataUrl });
      } else {
        onUpdateStaff({ ...member, photo: dataUrl });
        onNotify?.(`تم إرفاق صورة ${member.fullName} بنجاح`, 'success');
      }
    } catch {
      onNotify?.('تعذر معالجة الصورة المختارة.', 'info');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const roleMap: Record<StaffCategory, string> = {
      أستاذ: 'أستاذ(ة)',
      إداري: 'إطار إداري',
      سائق: 'سائق النقل المدرسي',
      مساعدة: 'مساعدة تقنية وإدارية',
      'عون خدمة': 'عون حراسة ونظافة',
    };
    const isPprCategory = newCat === 'أستاذ' || newCat === 'إداري';
    const member: StaffMember = {
      id: `STF-${Date.now()}`,
      ppr: isPprCategory
        ? newCnss.trim() || newCin.trim() || String(1800000 + staffMembers.length)
        : newCin.trim() || newCnss.trim() || String(1800000 + staffMembers.length),
      cin: newCin.trim() || undefined,
      cnss: !isPprCategory || isPrivate ? newCnss.trim() || undefined : undefined,
      contractType: newContract,
      hireDate: newHireDate || new Date().toISOString().slice(0, 10),
      fullName: newName.trim(),
      category: newCat,
      role: roleMap[newCat],
      subjectOrDept: newDept.trim() || newCat,
      degree: newDegree.trim() || undefined,
      address: newAddress.trim() || undefined,
      phone: newPhone.trim() || '0660000000',
      email: newEmail.trim() || undefined,
      photo: newPhoto || undefined,
    };
    onAddStaff(member);
    setNewName('');
    setNewCin('');
    setNewCnss('');
    setNewDept('');
    setNewDegree('');
    setNewAddress('');
    setNewPhone('');
    setNewEmail('');
    setNewHireDate(new Date().toISOString().slice(0, 10));
    setNewPhoto('');
    onNotify?.(`تمت إضافة الموظف(ة) ${member.fullName} بنجاح`, 'success');
  };

  const pendingImportCatRef = useRef<StaffCategory | null>(null);

  const triggerCategoryExcelImport = (category: StaffCategory | null) => {
    pendingImportCatRef.current = category;
    staffExcelRef.current?.click();
  };

  const handleStaffExcelImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetCat = pendingImportCatRef.current;
    pendingImportCatRef.current = null;
    if (!file) return;
    try {
      const parsed = await parseStaffExcelFile(
        file,
        targetCat ?? (staffCatFilter !== 'الكل' ? staffCatFilter : 'أستاذ'),
        Boolean(targetCat)
      );
      if (parsed.length === 0) {
        onNotify?.('لم يتم العثور على صفوف صالحة في ملف Excel المحدد.', 'info');
        return;
      }
      onImportStaff(parsed, 'merge');
      if (targetCat) {
        setStaffCatFilter(targetCat);
      }
      const catLabel = targetCat
        ? STAFF_IMPORT_SPECS.find((s) => s.category === targetCat)?.label ?? targetCat
        : 'الموظفين والأساتذة';
      onNotify?.(`تم استيراد ودمج ${parsed.length} في لائحة ${catLabel} بنجاح`, 'success');
    } catch {
      onNotify?.('تعذر قراءة ملف Excel للأساتذة والموظفين.', 'info');
    } finally {
      if (staffExcelRef.current) staffExcelRef.current.value = '';
    }
  };

  const handleSaveSettingsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAppSettings({
      deductionPerHour: Math.max(0, Math.min(5, Number(settingsDraft.deductionPerHour) || 0)),
      minConductScore: Math.max(0, Math.min(20, Number(settingsDraft.minConductScore) || 0)),
      absenceAlertHours: Math.max(1, Math.min(100, Number(settingsDraft.absenceAlertHours) || 6)),
      defaultSemester: settingsDraft.defaultSemester,
      showHijriDate: settingsDraft.showHijriDate,
    });
    onNotify?.('تم تحديث قواعد المواظبة وتفضيلات العرض بنجاح', 'success');
  };

  const handleDownloadJsonBackup = () => {
    const bundle: SchoolBackupBundle = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      ...backupData,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `نسخة_احتياطية_الإدارة_التربوية_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onNotify?.('تم تنزيل النسخة الاحتياطية الكاملة بنجاح', 'success');
  };

  const handleRestoreJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SchoolBackupBundle>;
      if (!parsed || typeof parsed !== 'object' || (!parsed.students && !parsed.schoolInfo)) {
        setBackupError('ملف النسخة الاحتياطية غير صالح أو لا يحتوي على بيانات التطبيق.');
        return;
      }
      onRestoreBackup(parsed);
      if (parsed.schoolInfo) setInfoDraft(parsed.schoolInfo);
      if (parsed.appSettings) setSettingsDraft(parsed.appSettings);
      onNotify?.('تمت استعادة البيانات من النسخة الاحتياطية بنجاح', 'success');
    } catch {
      setBackupError('تعذر قراءة الملف. تأكد من اختيار ملف JSON صحيح صادر عن التطبيق.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleExportEncryptedMbak = async () => {
    setBackupError(null);
    setVaultMsg(null);
    try {
      const bundle: SchoolBackupBundle = {
        version: '2.0-AES256',
        exportedAt: new Date().toISOString(),
        ...backupData,
      };
      await exportDeviceLockedVaultFile(bundle, schoolInfo.institution);
      setVaultMsg(
        `تم تصدير الخزنة المشفرة (.mbak) ومربوطة حصرياً ببصمة هذا الجهاز (${vaultStatus.hwid}).`
      );
      onNotify?.('تم تصدير الخزنة المشفرة الخاصة بهذا الجهاز بنجاح', 'success');
    } catch {
      setBackupError('تعذر تشفير ملف الخزنة.');
    }
  };

  const handleImportEncryptedMbak = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setBackupError(null);
    setVaultMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await importDeviceLockedVaultFile<Partial<SchoolBackupBundle>>(file);
      onRestoreBackup(parsed);
      if (parsed.schoolInfo) setInfoDraft(parsed.schoolInfo);
      if (parsed.appSettings) setSettingsDraft(parsed.appSettings);
      setVaultMsg('تم فك تشفير الخزنة بنجاح والتحقق من بصمة الجهاز.');
      onNotify?.('تمت استعادة البيانات من الخزنة المشفرة بنجاح', 'success');
    } catch (err) {
      setBackupError(
        err instanceof Error
          ? err.message
          : 'فشل فك التشفير: الملف غير صالح أو مخصص لجهاز آخر.'
      );
    } finally {
      if (mbakInputRef.current) mbakInputRef.current.value = '';
    }
  };

  const importLicenseFile = async (renewal: boolean) => {
    const desktop = window.mouainDesktop;
    const importFile = renewal ? desktop?.importRenewal : desktop?.importLicense;
    if (!importFile) {
      setLicenseFeedback('استيراد ملفات الترخيص متاح في نسخة Windows المكتبية فقط.');
      return;
    }
    try {
      const result = await importFile();
      if (result.canceled) return;
      if (!result.state) throw new Error('لم ترجع خدمة الترخيص حالة محدثة.');
      onUpdateLicense(result.state);
      setLicenseFeedback(
        renewal ? 'تم التحقق من ملف التجديد وتحديث الصلاحية.' : 'تم التحقق من ملف التفعيل وتثبيت الترخيص.'
      );
      onNotify?.(renewal ? 'تم تجديد الترخيص بنجاح' : 'تم تفعيل الترخيص بنجاح', 'success');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      setLicenseFeedback(message);
      onNotify?.(message, 'info');
    }
  };

  const copyHardwareId = async () => {
    try {
      if (!window.mouainDesktop?.copyHardwareId) {
        throw new Error('نسخ معرف الجهاز متاح في نسخة Windows المكتبية فقط.');
      }
      await window.mouainDesktop.copyHardwareId();
      setLicenseFeedback('تم نسخ معرف الجهاز.');
    } catch (error) {
      setLicenseFeedback(error instanceof Error ? error.message : String(error));
    }
  };

  return (
    <ModuleModal
      title={isFr ? 'Paramètres généraux, Sécurité & Gestion de base' : 'الإعدادات العامة، الحماية، وإدارة القاعدة'}
      subtitle={isFr ? `Configuration de l'établissement, liste du personnel et des utilisateurs — ${schoolInfo.institution}` : `تهيئة بيانات المؤسسة، لائحة الموظفين، وحسابات المستخدمين — ${schoolInfo.institution}`}
      maxWidthClass="max-w-5xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Top Settings Tabs */}
        <div className="flex flex-wrap items-center gap-2 bg-white p-2.5 border border-slate-300 rounded">
          {(
            [
              { id: 'institution', label: t('tabInstitution'), icon: Building2 },
              { id: 'staff', label: `${t('tabStaff')} (${staffMembers.length})`, icon: Users },
              { id: 'rules', label: t('tabRules'), icon: Sliders },
              { id: 'backup', label: t('tabBackup'), icon: Database },
              { id: 'security', label: t('tabSecurity'), icon: UserCheck },
              { id: 'network', label: isFr ? 'Réseau LAN' : 'الشبكة المحلية (LAN)', icon: Network },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#a4463f] text-white border-[#7e2822]'
                    : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: بيانات المؤسسة والوثائق */}
        {activeTab === 'institution' && (
          <form
            onSubmit={handleSaveInfoSubmit}
            className="bg-white border border-slate-300 rounded p-4 sm:p-5 space-y-4"
          >
            <div className="border-b pb-2.5">
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                {isFr ? "Identité administrative de l'établissement et en-tête officiel" : 'الهوية الإدارية للمؤسسة والترويسة الرسمية'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isFr ? "Ces informations s'affichent sur l'écran d'accueil et en en-tête de tous les documents officiels." : 'تظهر هذه المعلومات في الشاشة الرئيسية وفي ترويسة جميع المطبوعات الرسمية (الأذون، المحاضر، وكشوف النقط).'}
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-300 rounded p-3 space-y-2">
              <div className="text-xs font-extrabold text-amber-950">{isFr ? "Type d'établissement :" : 'طبيعة المؤسسة التعليمية:'}</div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      value: 'خصوصي',
                      label: isFr ? 'Enseignement privé (Loi 06.00)' : 'مؤسسة للتعليم المدرسي الخصوصي (القانون 06.00)',
                    },
                    {
                      value: 'عمومي',
                      label: isFr ? 'Établissement scolaire public' : 'مؤسسة تعليمية عمومية',
                    },
                  ] as const
                ).map((opt) => {
                  const selected = (infoDraft.institutionType ?? 'خصوصي') === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setInfoDraft((p) => ({ ...p, institutionType: opt.value }))
                      }
                      className={`px-3.5 py-2 text-xs font-bold rounded border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#a4463f] text-white border-[#7e2822]'
                          : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Académie Régionale (AREF)' : 'الأكاديمية الجهوية للتربية والتكوين'}
                <input
                  type="text"
                  required
                  value={infoDraft.academy}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, academy: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Direction Provinciale' : 'المديرية الإقليمية'}
                <input
                  type="text"
                  required
                  value={infoDraft.directorate}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, directorate: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? "Nom de l'établissement" : 'اسم المؤسسة التعليمية'}
                <input
                  type="text"
                  required
                  value={infoDraft.institution}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, institution: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Année scolaire' : 'الموسم الدراسي'}
                <input
                  type="text"
                  required
                  value={infoDraft.academicYear}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, academicYear: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white tabular-nums"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? "Nom du Directeur/Directrice" : ((infoDraft.institutionType ?? 'خصوصي') === 'خصوصي'
                  ? 'اسم المدير(ة) التربوي'
                  : 'اسم مدير(ة) المؤسسة')}
                <input
                  type="text"
                  value={infoDraft.directorName ?? ''}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, directorName: e.target.value }))}
                  placeholder="مثال: ذ. محمد الإدريسي"
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Nom du Surveillant Général' : 'اسم الحارس العام للخارجية'}
                <input
                  type="text"
                  value={infoDraft.supervisorName ?? ''}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, supervisorName: e.target.value }))}
                  placeholder="مثال: ذ. رشيد الدليغي"
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                />
              </label>

              {(infoDraft.institutionType ?? 'خصوصي') === 'خصوصي' && (
                <>
                  <label className="block text-xs font-bold text-slate-700">
                    {isFr ? 'Nom du Fondateur / Représentant légal' : 'اسم المؤسس / الممثل القانوني'}
                    <input
                      type="text"
                      value={infoDraft.founderName ?? ''}
                      onChange={(e) => setInfoDraft((p) => ({ ...p, founderName: e.target.value }))}
                      placeholder="مثال: السيد(ة) المؤسس..."
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                    />
                  </label>

                  <label className="block text-xs font-bold text-slate-700">
                    {isFr ? "N° d'autorisation de l'AREF" : 'رقم الترخيص الأكاديمي (القانون 06.00)'}
                    <input
                      type="text"
                      value={infoDraft.authorizationNumber ?? ''}
                      onChange={(e) =>
                        setInfoDraft((p) => ({ ...p, authorizationNumber: e.target.value }))
                      }
                      placeholder="مثال: ترخيص أكاديمي 06.00 / 2026"
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                    />
                  </label>
                </>
              )}

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Ville / Commune' : 'المدينة / الجماعة (للمراسلات)'}
                <input
                  type="text"
                  value={infoDraft.city ?? ''}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, city: e.target.value }))}
                  placeholder="مثال: لكتاوة"
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Lien "Autres applications" en bas' : 'رابط «تطبيقات أخرى» أسفل اللوحة'}
                <input
                  type="url"
                  dir="ltr"
                  value={infoDraft.otherAppsUrl}
                  onChange={(e) => setInfoDraft((p) => ({ ...p, otherAppsUrl: e.target.value }))}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white text-left"
                />
              </label>
            </div>

            {/* Optional School Emblem / Logo for Excel & Print Center Header */}
            <div className="bg-slate-50 border border-slate-300 rounded p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={infoDraft.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
                  alt="شعار الترويسة"
                  className="w-12 h-12 rounded border border-slate-300 bg-white p-1 object-contain"
                />
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    شعار الترويسة الوسطى (في ملفات Excel والمطبوعات)
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {infoDraft.logo
                      ? 'تم تعيين شعار خاص بالمؤسسة.'
                      : 'يُستخدم الشعار الرسمي للمملكة المغربية افتراضياً، ويمكنك رفع شعار مؤسستك الخاص.'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  ref={schoolLogoInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      const dataUrl = await resizeStaffPhotoFile(file, 220);
                      setInfoDraft((p) => ({ ...p, logo: dataUrl }));
                      onNotify?.('تم تحميل الشعار بنجاح — اضغط «حفظ بيانات المؤسسة» لتثبيته', 'info');
                    } catch {
                      onNotify?.('تعذر قراءة ملف الشعار.', 'info');
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => schoolLogoInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>رفع شعار خاص</span>
                </button>
                {infoDraft.logo && (
                  <button
                    type="button"
                    onClick={() => setInfoDraft((p) => ({ ...p, logo: '' }))}
                    className="px-2.5 py-1.5 text-xs font-bold text-red-700 hover:underline cursor-pointer"
                  >
                    استعادة الشعار الرسمي
                  </button>
                )}
              </div>
            </div>

            <div className="pt-2 border-t flex justify-end">
              <button
                type="button"
                onClick={(e) => void handleSaveInfoSubmit(e)}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 active:scale-95 text-white rounded cursor-pointer shadow-sm transition-all"
              >
                <Save className="w-4 h-4" />
                <span>حفظ بيانات المؤسسة</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: إدارة لائحة الأساتذة والموظفين */}
        {activeTab === 'staff' && (
          <div className="space-y-4">
            {/* Bulk Excel Actions Bar */}
            <div className="bg-emerald-50 border border-emerald-300 rounded p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs sm:text-sm text-emerald-950 font-extrabold">
                    تحميل النماذج واستيراد اللوائح حسب الفئة (Excel .xlsx):
                  </div>
                  <div className="text-[11px] text-emerald-900 mt-0.5">
                    حمّل نموذج كل فئة واملأه، أو استورد ملفك مباشرة من زر الاستيراد الخاص بكل فئة أدناه:
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={staffExcelRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleStaffExcelImport}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => triggerCategoryExcelImport(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shadow-xs"
                    title="استيراد ملف يحتوي على عدة فئات معاً"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>استيراد ملف شامل (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      exportStaffToExcel(
                        staffCatFilter === 'الكل' ? staffMembers : filteredStaff,
                        staffCatFilter === 'الكل' ? undefined : staffCatFilter
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>
                      {isFr
                        ? 'Exporter la liste'
                        : staffCatFilter === 'الكل'
                        ? 'تصدير اللائحة الكاملة'
                        : staffCatFilter === 'إداري'
                        ? 'تصدير لائحة الإدارة (Excel)'
                        : staffCatFilter === 'سائق'
                        ? 'تصدير لائحة السائقين (Excel)'
                        : staffCatFilter === 'مساعدة'
                        ? 'تصدير لائحة المساعدات (Excel)'
                        : staffCatFilter === 'عون خدمة'
                        ? 'تصدير لائحة الأعوان (Excel)'
                        : 'تصدير لائحة الأساتذة (Excel)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Per-category Download + Import Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-2 border-t border-emerald-200">
                {STAFF_IMPORT_SPECS.map((spec) => (
                  <div
                    key={spec.category}
                    className={`rounded border p-2 flex flex-col justify-between gap-2 ${spec.cardBorder}`}
                  >
                    <div className="flex items-center justify-between text-xs font-black text-slate-900">
                      <span>
                        {spec.icon} {spec.label}
                      </span>
                      <span className="px-1.5 py-0.5 text-[10px] rounded bg-white border border-slate-200 tabular-nums">
                        {staffMembers.filter((m) => m.category === spec.category).length}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => downloadStaffTemplate(spec.category)}
                        className="flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded cursor-pointer"
                        title={`تحميل نموذج ${spec.label}`}
                      >
                        <Download className="w-3 h-3" />
                        <span>نموذج</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerCategoryExcelImport(spec.category)}
                        className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 text-[11px] font-bold text-white rounded cursor-pointer ${spec.btnBg}`}
                        title={`استيراد لائحة ${spec.label} من Excel`}
                      >
                        <Upload className="w-3 h-3" />
                        <span>استيراد</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="text-[11px] text-emerald-800 bg-white/70 border border-emerald-200 rounded px-2.5 py-1.5">
                ملاحظة: عند الضغط على «استيراد» لأي فئة (الإداريين، السائقين، المساعدات، الأعوان، الأساتذة)، يتم دمج اللائحة وإظهارها مباشرة في الجدول بأعمدتها الخاصة.
              </div>
            </div>

            {/* Add Staff Form */}
            <form
              onSubmit={handleCreateStaff}
              className="bg-white border border-slate-300 rounded p-3.5 space-y-2.5"
            >
              <div className="text-xs font-extrabold text-slate-800">
                إضافة أستاذ(ة) أو موظف جديد يدوياً:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder={
                    newCat === 'أستاذ'
                      ? 'اسم الأستاذ(ة) الكامل...'
                      : newCat === 'إداري'
                      ? 'اسم الموظف الإداري الكامل...'
                      : newCat === 'سائق'
                      ? 'اسم السائق الكامل...'
                      : newCat === 'مساعدة'
                      ? 'اسم المساعدة الكامل...'
                      : 'اسم العون الكامل...'
                  }
                  className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value as StaffCategory)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  {STAFF_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={newContract}
                  onChange={(e) =>
                    setNewContract(e.target.value as NonNullable<StaffMember['contractType']>)
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  <option value="قار">قار</option>
                  <option value="غير قار">غير قار</option>
                  <option value="بالساعات">أستاذ بالساعات</option>
                  <option value="مؤقت">عقد مؤقت / موسمي</option>
                </select>

                <input
                  type="text"
                  value={newDept}
                  onChange={(e) => setNewDept(e.target.value)}
                  placeholder={
                    newCat === 'أستاذ'
                      ? 'المادة المدرسة...'
                      : newCat === 'إداري'
                      ? 'المنصب / المهمة الإدارية...'
                      : newCat === 'سائق'
                      ? 'خط السير / رقم الحافلة...'
                      : newCat === 'مساعدة'
                      ? 'المهمة / القسم أو الحافلة...'
                      : 'المهمة (حراسة، نظافة، صيانة)...'
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={newDegree}
                  onChange={(e) => setNewDegree(e.target.value)}
                  placeholder={
                    newCat === 'سائق'
                      ? 'رخصة السياقة وصنفها (مثل: صنف D)...'
                      : newCat === 'مساعدة' || newCat === 'عون خدمة'
                      ? 'الدبلوم / شهادة التكوين...'
                      : 'الشهادة المحصل عليها...'
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={newCin}
                  onChange={(e) => setNewCin(e.target.value)}
                  placeholder="رقم البطاقة الوطنية (CIN)"
                  className="px-3 py-2 text-sm border border-slate-300 rounded font-mono"
                />
                <input
                  type="text"
                  value={newCnss}
                  onChange={(e) => setNewCnss(e.target.value)}
                  placeholder={
                    newCat === 'أستاذ' || newCat === 'إداري'
                      ? isPrivate
                        ? 'رقم التأجير / CNSS'
                        : 'رقم التأجير (PPR)'
                      : 'رقم الضمان الاجتماعي (CNSS)'
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded font-mono"
                />

                <input
                  type="text"
                  value={newAddress}
                  onChange={(e) => setNewAddress(e.target.value)}
                  placeholder="العنوان..."
                  className="px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="الهاتف..."
                  className="px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="email"
                  dir="ltr"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="email@institution.ma"
                  className="px-3 py-2 text-sm border border-slate-300 rounded text-left"
                />
                <label className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-bold text-slate-700 border border-slate-300 rounded bg-slate-50">
                  <span className="shrink-0">الالتحاق:</span>
                  <input
                    type="date"
                    value={newHireDate}
                    onChange={(e) => setNewHireDate(e.target.value)}
                    title="تاريخ الالتحاق بالمؤسسة"
                    className="flex-1 min-w-0 bg-transparent text-xs font-mono tabular-nums focus:outline-none"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded cursor-pointer">
                    <Camera className="w-3.5 h-3.5 text-blue-700" />
                    <span>{newPhoto ? 'تغيير الصورة' : 'إرفاق صورة شخصية'}</span>
                    <input
                      ref={newPhotoInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePickNewPhoto}
                      className="hidden"
                    />
                  </label>
                  {newPhoto && (
                    <div className="flex items-center gap-1.5">
                      <img
                        src={newPhoto}
                        alt="معاينة"
                        className="w-8 h-8 rounded object-cover border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={() => setNewPhoto('')}
                        className="text-[11px] font-bold text-red-700 hover:underline cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  )}
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة للائحة</span>
                </button>
              </div>
            </form>

            {/* Search & Filter */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 border border-slate-300 rounded">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['الكل', ...STAFF_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setStaffCatFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-bold rounded border cursor-pointer ${
                      staffCatFilter === cat
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {cat === 'الكل'
                      ? 'الكل'
                      : cat === 'إداري'
                      ? 'الإدارة'
                      : cat === 'أستاذ'
                      ? 'الأساتذة'
                      : cat === 'سائق'
                      ? 'السائقون'
                      : cat === 'مساعدة'
                      ? 'المساعدات'
                      : 'الأعوان'}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                placeholder="بحث بالاسم، المادة، الشهادة، CIN، العنوان..."
                className="px-3 py-1.5 text-xs border border-slate-300 rounded w-full sm:w-64"
              />
            </div>

            {/* Staff Directory Table */}
            <div className="bg-white border border-slate-300 rounded overflow-hidden">
              <div className="overflow-x-auto max-h-[48vh]">
                <table className="w-full text-xs sm:text-sm text-right">
                  <thead className="bg-slate-100 border-b border-slate-300 sticky top-0 z-10">
                    <tr>
                      <th className="p-2.5">
                        {staffCatFilter === 'إداري'
                          ? 'الصورة واسم الموظف(ة)'
                          : staffCatFilter === 'سائق'
                          ? 'الصورة واسم السائق'
                          : staffCatFilter === 'مساعدة'
                          ? 'الصورة واسم المساعدة'
                          : staffCatFilter === 'عون خدمة'
                          ? 'الصورة واسم العون'
                          : staffCatFilter === 'أستاذ'
                          ? 'الصورة واسم الأستاذ(ة)'
                          : 'الصورة، اسم الموظف(ة) والفئة'}
                      </th>
                      <th className="p-2.5">
                        {staffCatFilter === 'إداري'
                          ? 'المنصب / المهمة الإدارية'
                          : staffCatFilter === 'سائق'
                          ? 'خط السير / الحافلة'
                          : staffCatFilter === 'مساعدة'
                          ? 'المهمة / القسم أو الحافلة'
                          : staffCatFilter === 'عون خدمة'
                          ? 'المهمة ومجال العمل'
                          : staffCatFilter === 'أستاذ'
                          ? 'المادة المدرسة'
                          : 'المهمة / المادة'}
                      </th>
                      <th className="p-2.5">
                        {staffCatFilter === 'سائق'
                          ? 'رخصة السياقة وصنفها'
                          : staffCatFilter === 'مساعدة'
                          ? 'الدبلوم / التكوين'
                          : staffCatFilter === 'عون خدمة'
                          ? 'التكوين / التأهيل'
                          : 'الشهادة المحصل عليها'}
                      </th>
                      <th className="p-2.5">
                        {staffCatFilter === 'سائق' || staffCatFilter === 'مساعدة' || staffCatFilter === 'عون خدمة'
                          ? 'CIN / CNSS / تاريخ الالتحاق'
                          : 'التأجير / CIN / تاريخ الالتحاق'}
                      </th>
                      <th className="p-2.5">
                        {staffCatFilter === 'سائق' || staffCatFilter === 'مساعدة' || staffCatFilter === 'عون خدمة'
                          ? 'الهاتف والعنوان'
                          : 'العنوان والهاتف والإيميل'}
                      </th>
                      <th className="p-2.5">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredStaff.map((st) => {
                      const isEditing = editingStaffId === st.id && staffEditDraft;
                      const currentPhoto = isEditing ? staffEditDraft.photo : st.photo;
                      const initials = st.fullName
                        .replace(/^(ذ\.|ذة\.|السيد|السيدة)\s*/g, '')
                        .trim()
                        .slice(0, 2);

                      return (
                        <tr key={st.id} className="border-b border-slate-200 hover:bg-slate-50 align-top">
                          <td className="p-2.5">
                            <div className="flex items-start gap-2.5">
                              <div className="relative shrink-0">
                                {currentPhoto ? (
                                  <img
                                    src={currentPhoto}
                                    alt={st.fullName}
                                    className="w-10 h-10 rounded object-cover border border-slate-300"
                                  />
                                ) : (
                                  <div className="w-10 h-10 rounded bg-slate-200 text-slate-700 font-extrabold text-xs flex items-center justify-center border border-slate-300">
                                    {initials || 'أس'}
                                  </div>
                                )}
                                <label
                                  title="إرفاق أو تغيير الصورة"
                                  className="mt-1 inline-flex items-center justify-center w-10 py-0.5 bg-white hover:bg-blue-50 text-blue-700 border border-slate-300 rounded cursor-pointer text-[10px] font-bold"
                                >
                                  <Camera className="w-3 h-3" />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => handlePickRowPhoto(st, e, Boolean(isEditing))}
                                    className="hidden"
                                  />
                                </label>
                              </div>

                              <div className="min-w-[140px] flex-1">
                                {isEditing ? (
                                  <div className="space-y-1">
                                    <input
                                      type="text"
                                      value={staffEditDraft.fullName}
                                      onChange={(e) =>
                                        setStaffEditDraft({
                                          ...staffEditDraft,
                                          fullName: e.target.value,
                                        })
                                      }
                                      className="w-full px-2 py-1 text-xs border border-blue-500 rounded font-bold"
                                    />
                                    <div className="flex gap-1">
                                      <select
                                        value={staffEditDraft.category}
                                        onChange={(e) =>
                                          setStaffEditDraft({
                                            ...staffEditDraft,
                                            category: e.target.value as StaffCategory,
                                          })
                                        }
                                        className="px-1.5 py-1 text-[11px] border border-blue-500 rounded bg-white"
                                      >
                                        {STAFF_CATEGORIES.map((c) => (
                                          <option key={c} value={c}>
                                            {c}
                                          </option>
                                        ))}
                                      </select>
                                      <select
                                        value={staffEditDraft.contractType ?? 'قار'}
                                        onChange={(e) =>
                                          setStaffEditDraft({
                                            ...staffEditDraft,
                                            contractType: e.target.value as StaffMember['contractType'],
                                          })
                                        }
                                        className="px-1.5 py-1 text-[11px] border border-blue-500 rounded bg-white"
                                      >
                                        <option value="قار">قار</option>
                                        <option value="غير قار">غير قار</option>
                                        <option value="بالساعات">بالساعات</option>
                                        <option value="مؤقت">مؤقت</option>
                                      </select>
                                    </div>
                                  </div>
                                ) : (
                                  <div>
                                    <div className="font-extrabold text-slate-900">{st.fullName}</div>
                                    <div className="text-[11px] text-slate-600 mt-0.5">
                                      {st.category}
                                      {st.contractType ? ` · ${st.contractType}` : ''}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          <td className="p-2.5 min-w-[140px]">
                            {isEditing ? (
                              <input
                                type="text"
                                value={staffEditDraft.subjectOrDept}
                                onChange={(e) =>
                                  setStaffEditDraft({
                                    ...staffEditDraft,
                                    subjectOrDept: e.target.value,
                                  })
                                }
                                placeholder={
                                  staffEditDraft.category === 'إداري'
                                    ? 'المنصب / المهمة الإدارية'
                                    : staffEditDraft.category === 'سائق'
                                    ? 'خط السير / الحافلة'
                                    : staffEditDraft.category === 'مساعدة'
                                    ? 'المهمة / القسم أو الحافلة'
                                    : staffEditDraft.category === 'عون خدمة'
                                    ? 'المهمة ومجال العمل'
                                    : 'المادة المدرسة'
                                }
                                className="w-full px-2 py-1 text-xs border border-blue-500 rounded"
                              />
                            ) : (
                              <div className="font-bold text-slate-800">{st.subjectOrDept}</div>
                            )}
                          </td>

                          <td className="p-2.5 min-w-[150px]">
                            {isEditing ? (
                              <input
                                type="text"
                                value={staffEditDraft.degree ?? ''}
                                onChange={(e) =>
                                  setStaffEditDraft({
                                    ...staffEditDraft,
                                    degree: e.target.value,
                                  })
                                }
                                placeholder={
                                  staffEditDraft.category === 'سائق'
                                    ? 'رخصة السياقة وصنفها'
                                    : staffEditDraft.category === 'مساعدة' || staffEditDraft.category === 'عون خدمة'
                                    ? 'الدبلوم / التكوين'
                                    : 'الشهادة المحصل عليها'
                                }
                                className="w-full px-2 py-1 text-xs border border-blue-500 rounded"
                              />
                            ) : st.degree ? (
                              <div className="text-xs text-slate-700 flex items-center gap-1">
                                <GraduationCap className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                                <span>{st.degree}</span>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </td>

                          <td className="p-2.5 font-mono tabular-nums text-xs">
                            {isEditing ? (
                              <div className="space-y-1">
                                {(staffEditDraft.category === 'أستاذ' || staffEditDraft.category === 'إداري') && (
                                  <input
                                    type="text"
                                    value={staffEditDraft.ppr}
                                    onChange={(e) =>
                                      setStaffEditDraft({ ...staffEditDraft, ppr: e.target.value })
                                    }
                                    placeholder="رقم التأجير"
                                    className="w-28 px-2 py-1 text-xs border border-blue-500 rounded font-mono"
                                  />
                                )}
                                <input
                                  type="text"
                                  value={staffEditDraft.cin ?? ''}
                                  onChange={(e) =>
                                    setStaffEditDraft({ ...staffEditDraft, cin: e.target.value })
                                  }
                                  placeholder="البطاقة الوطنية (CIN)"
                                  className="w-28 px-2 py-1 text-xs border border-blue-500 rounded font-mono"
                                />
                                {(staffEditDraft.category !== 'أستاذ' || isPrivate) && (
                                  <input
                                    type="text"
                                    value={staffEditDraft.cnss ?? ''}
                                    onChange={(e) =>
                                      setStaffEditDraft({ ...staffEditDraft, cnss: e.target.value })
                                    }
                                    placeholder="CNSS"
                                    className="w-28 px-2 py-1 text-xs border border-blue-500 rounded font-mono"
                                  />
                                )}
                                <input
                                  type="date"
                                  value={staffEditDraft.hireDate ?? ''}
                                  onChange={(e) =>
                                    setStaffEditDraft({
                                      ...staffEditDraft,
                                      hireDate: e.target.value,
                                    })
                                  }
                                  title="تاريخ الالتحاق بالمؤسسة"
                                  className="w-28 px-1.5 py-1 text-[11px] border border-blue-500 rounded font-mono"
                                />
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                {(st.category === 'أستاذ' || st.category === 'إداري') && st.ppr && (
                                  <div className="font-bold text-slate-800">التأجير: {st.ppr}</div>
                                )}
                                {st.cin && <div className="text-[11px] text-slate-600">CIN: {st.cin}</div>}
                                {st.cnss && (
                                  <div className="text-[11px] text-slate-600">CNSS: {st.cnss}</div>
                                )}
                                {st.hireDate && (
                                  <div className="text-[11px] text-emerald-800 font-semibold">
                                    الالتحاق: {st.hireDate}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="p-2.5 text-xs min-w-[180px]">
                            {isEditing ? (
                              <div className="space-y-1">
                                <input
                                  type="text"
                                  value={staffEditDraft.address ?? ''}
                                  onChange={(e) =>
                                    setStaffEditDraft({ ...staffEditDraft, address: e.target.value })
                                  }
                                  placeholder="العنوان"
                                  className="w-full px-2 py-1 text-xs border border-blue-500 rounded"
                                />
                                <input
                                  type="text"
                                  value={staffEditDraft.phone}
                                  onChange={(e) =>
                                    setStaffEditDraft({ ...staffEditDraft, phone: e.target.value })
                                  }
                                  placeholder="الهاتف"
                                  className="w-full px-2 py-1 text-xs border border-blue-500 rounded"
                                />
                                <input
                                  type="email"
                                  dir="ltr"
                                  value={staffEditDraft.email ?? ''}
                                  onChange={(e) =>
                                    setStaffEditDraft({ ...staffEditDraft, email: e.target.value })
                                  }
                                  placeholder="email"
                                  className="w-full px-2 py-1 text-xs border border-blue-500 rounded text-left"
                                />
                              </div>
                            ) : (
                              <div className="space-y-0.5">
                                <div className="tabular-nums font-bold text-slate-800">
                                  {st.phone}
                                </div>
                                {st.address && (
                                  <div className="text-[11px] text-slate-600 flex items-center gap-1">
                                    <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                    <span>{st.address}</span>
                                  </div>
                                )}
                                {st.email && (
                                  <div
                                    dir="ltr"
                                    className="text-[11px] text-blue-700 flex items-center justify-end gap-1"
                                  >
                                    <span>{st.email}</span>
                                    <Mail className="w-3 h-3 shrink-0" />
                                  </div>
                                )}
                              </div>
                            )}
                          </td>

                          <td className="p-2.5 whitespace-nowrap">
                            {isEditing ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onUpdateStaff(staffEditDraft);
                                    setEditingStaffId(null);
                                    setStaffEditDraft(null);
                                    onNotify?.('تم تحديث بيانات الأستاذ/الموظف بنجاح', 'success');
                                  }}
                                  className="p-1.5 bg-emerald-600 text-white rounded cursor-pointer"
                                  title="حفظ"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStaffId(null);
                                    setStaffEditDraft(null);
                                  }}
                                  className="p-1.5 bg-slate-200 text-slate-700 rounded cursor-pointer"
                                  title="إلغاء"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : confirmDeleteStaffId === st.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    onDeleteStaff(st.id);
                                    setConfirmDeleteStaffId(null);
                                    onNotify?.(`تم حذف ${st.fullName} من اللائحة`, 'info');
                                  }}
                                  className="px-2 py-1 text-[11px] font-bold bg-red-600 text-white rounded cursor-pointer"
                                >
                                  تأكيد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteStaffId(null)}
                                  className="px-1.5 py-1 text-[11px] font-bold bg-slate-200 text-slate-700 rounded cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStaffId(st.id);
                                    setStaffEditDraft({ ...st });
                                  }}
                                  className="p-1.5 bg-blue-50 text-blue-700 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer"
                                  title="تعديل"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteStaffId(st.id)}
                                  className="p-1.5 bg-red-50 text-red-700 border border-red-200 rounded hover:bg-red-100 cursor-pointer"
                                  title="حذف"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {filteredStaff.length === 0 && (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-slate-500">
                          {isFr ? 'Aucun enseignant ou employé correspondant.' : 'لا يوجد أساتذة أو موظفون مطابقون لبحثك.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: قواعد المواظبة والعرض */}
        {activeTab === 'rules' && (
          <form
            onSubmit={handleSaveSettingsSubmit}
            className="bg-white border border-slate-300 rounded p-4 sm:p-5 space-y-4"
          >
            <div className="border-b pb-2.5">
              <h3 className="font-extrabold text-sm sm:text-base text-slate-900">
                {isFr ? "Règles d'assiduité et préférences d'affichage" : 'الضوابط التربوية لحساب المواظبة وتفضيلات الواجهة'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isFr ? "Ces valeurs par défaut sont appliquées automatiquement lors du calcul des notes d'assiduité." : 'تُعتمد هذه القيم الافتراضية تلقائياً عند احتساب نقط المواظبة ومتابعة غياب التلاميذ.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Déduction par heure non justifiée (sur 20)' : 'مقدار الخصم عن كل ساعة غياب غير مبررة (من 20)'}
                <input
                  type="number"
                  step="0.25"
                  min={0}
                  max={5}
                  value={settingsDraft.deductionPerHour}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, deductionPerHour: Number(e.target.value) }))
                  }
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? "Note minimale d'assiduité (seuil plancher)" : 'الحد الأدنى لنقطة المواظبة (العتبة الدنيا)'}
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={settingsDraft.minConductScore}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, minConductScore: Number(e.target.value) }))
                  }
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? "Seuil d'alerte convocation du tuteur (heures)" : 'عتبة التنبيه لاستدعاء ولي الأمر (ساعات الغياب)'}
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={settingsDraft.absenceAlertHours}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({ ...p, absenceAlertHours: Number(e.target.value) }))
                  }
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                {isFr ? 'Semestre par défaut' : 'الأسدوس الدراسي الافتراضي'}
                <select
                  value={settingsDraft.defaultSemester}
                  onChange={(e) =>
                    setSettingsDraft((p) => ({
                      ...p,
                      defaultSemester: e.target.value as AppSettings['defaultSemester'],
                    }))
                  }
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  <option value="الأسدوس الأول">{isFr ? '1er Semestre' : 'الأسدوس الأول'}</option>
                  <option value="الأسدوس الثاني">{isFr ? '2ème Semestre' : 'الأسدوس الثاني'}</option>
                </select>
              </label>
            </div>

            <label className="flex items-center gap-2.5 p-3 bg-slate-50 border border-slate-200 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={settingsDraft.showHijriDate}
                onChange={(e) =>
                  setSettingsDraft((p) => ({ ...p, showHijriDate: e.target.checked }))
                }
                className="w-4 h-4"
              />
              <div>
                <div className="text-xs sm:text-sm font-bold text-slate-900">
                  {isFr ? "Afficher la date hégirienne à côté de la date grégorienne" : 'إظهار التاريخ الهجري بجانب التاريخ الميلادي في الشاشة الرئيسية'}
                </div>
                <div className="text-[11px] text-slate-500">
                  عند إلغاء التفعيل يظهر التاريخ الميلادي فقط في شريط اليوم.
                </div>
              </div>
            </label>

            {/* Language Setting Selector */}
            <div className="p-3 bg-slate-50 border border-slate-200 rounded">
              <label className="block text-xs font-bold text-slate-700">
                لغة واجهة التطبيق / Langue de l'application
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as 'ar' | 'fr')}
                  className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-bold text-slate-800"
                >
                  <option value="ar">العربية (Arabe - من اليمين لليسار)</option>
                  <option value="fr">Français (الفرنسية - De gauche à droite)</option>
                </select>
              </label>
              <div className="text-[11px] text-slate-500 mt-1">
                يمكن أيضاً تبديل اللغة مباشرة وبنقرة واحدة من الزر العلوي في الشاشة الرئيسية (FR / عربي).
              </div>
            </div>

            <div className="pt-2 border-t flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isFr ? 'Enregistrer les règles' : 'حفظ القواعد والتفضيلات'}</span>
              </button>
            </div>
          </form>
        )}

        {/* TAB 4: النسخ الاحتياطي وإدارة البيانات */}
        {activeTab === 'backup' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Backup & Restore Card */}
              <div className="bg-white border border-slate-300 rounded p-4 space-y-3">
                <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2">
                  {isFr ? 'Sauvegarde complète et restauration (JSON)' : 'النسخ الاحتياطي الشامل واستعادة البيانات (JSON)'}
                </h3>
                <p className="text-xs text-slate-600 leading-5">
                  احفظ نسخة كاملة من جميع بيانات المؤسسة (التلاميذ، الموظفين، سجل الغيابات، المجالس،
                  الأندية، اليومية، والمراسلات) لنقلها إلى حاسوب آخر أو استعادتها لاحقاً.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadJsonBackup}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isFr ? 'Exporter sauvegarde complète' : 'تصدير نسخة احتياطية كاملة'}</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{isFr ? 'Restaurer sauvegarde' : 'استيراد نسخة احتياطية'}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={handleRestoreJsonFile}
                      className="hidden"
                    />
                  </label>
                </div>

                {isElectronApp() && (
                  <div className="p-3 bg-slate-50 border-2 border-blue-900/40 rounded-lg text-xs space-y-2.5">
                    <div className="font-black text-blue-950 flex flex-wrap items-center justify-between gap-1 border-b border-blue-900/20 pb-1.5">
                      <div className="flex items-center gap-1.5">
                        <Database className="w-4 h-4 text-blue-800" />
                        <span className="text-sm">قاعدة البيانات المدمجة (SQLite Engine)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {appPathsInfo?.isPortable ? (
                          <span className="text-[10px] bg-emerald-100 text-emerald-900 border border-emerald-300 px-2 py-0.5 rounded font-bold">
                            🚀 نسخة محمولة (Portable على الفلاش ميموري)
                          </span>
                        ) : (
                          <span className="text-[10px] bg-blue-100 text-blue-900 border border-blue-300 px-2 py-0.5 rounded font-bold">
                            💻 نسخة مثبتة (نظامية في AppData)
                          </span>
                        )}
                        <span className="text-[10px] bg-blue-900 text-white px-2 py-0.5 rounded font-mono font-bold">
                          laaraari_database.sqlite
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px] font-bold">
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <div className="text-slate-500 text-[10px]">جدول إعدادات المؤسسة</div>
                        <div className="text-emerald-700 font-black">مفعّل (school_settings)</div>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <div className="text-slate-500 text-[10px]">عدد التلاميذ المسجلين</div>
                        <div className="text-blue-950 font-black text-xs">{sqliteStats?.studentsCount ?? backupData.students.length}</div>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <div className="text-slate-500 text-[10px]">الملفات المدرسية</div>
                        <div className="text-blue-950 font-black text-xs">{(sqliteStats?.transfersCount ?? backupData.fileTransfers.length) + (sqliteStats?.requestsCount ?? backupData.fileRequests.length)}</div>
                      </div>
                      <div className="bg-white p-2 rounded border border-slate-200">
                        <div className="text-slate-500 text-[10px]">حجم قاعدة البيانات</div>
                        <div className="text-blue-950 font-black text-xs font-mono">{sqliteStats?.sizeKb ? `${sqliteStats.sizeKb} KB` : 'جاهز'}</div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-700 leading-4 space-y-1">
                      <div>
                        تعمل قاعدة بيانات <code className="bg-slate-200 px-1 rounded text-black font-bold">laaraari_database.sqlite</code> بنظام المعاملات الفورية WAL mode لحماية البيانات من التلف وتأمين الاستعلامات بسرعة فائقة.
                      </div>
                      <div className="text-[10px] text-slate-600 font-mono break-all bg-white p-1.5 rounded border border-slate-200">
                        <span className="font-bold text-slate-800 font-sans">مسار الحفظ الفعلي: </span>
                        {appPathsInfo?.sqliteDbPath || sqliteStats?.databasePath || 'جاري التحميل...'}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void openAppDataFolder()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-900 hover:bg-blue-950 text-white rounded cursor-pointer shadow-sm"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        <span>فتح مجلد قاعدة البيانات</span>
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await backupSqliteDatabase();
                          if (res?.success) {
                            setVaultMsg(`تم نسخ قاعدة بيانات SQLite بنجاح في مجلد النسخ: ${res.path}`);
                          } else {
                            const resJson = await createDesktopBackup('يدوي');
                            if (resJson?.success) {
                              setVaultMsg(`تم إنشاء نقطة استعادة فورية بنجاح: ${resJson.filename}`);
                            }
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white hover:bg-blue-50 text-blue-900 border border-blue-400 rounded cursor-pointer shadow-sm"
                      >
                        <Database className="w-3.5 h-3.5" />
                        <span>أخذ نسخة احتياطية من SQLite (.sqlite)</span>
                      </button>
                    </div>
                  </div>
                )}

                {backupError && (
                  <div className="text-xs font-bold text-red-700 bg-red-50 border border-red-200 rounded p-2">
                    {backupError}
                  </div>
                )}
                {vaultMsg && (
                  <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-2">
                    {vaultMsg}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>خزنة مشفرة مرتبطة بهذا الجهاز فقط (.mbak - AES-256-GCM)</span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    لا يمكن فك تشفير هذا الملف إذا نُقل إلى جهاز آخر ببصمة مختلفة عن ({vaultStatus.hwid}).
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleExportEncryptedMbak}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white rounded cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>تصدير خزنة مشفرة (.mbak)</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 rounded cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>استيراد خزنة (.mbak)</span>
                      <input
                        ref={mbakInputRef}
                        type="file"
                        accept=".mbak"
                        onChange={handleImportEncryptedMbak}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Excel Quick Exports */}
              <div className="bg-white border border-slate-300 rounded p-4 space-y-3">
                <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2">
                  {isFr ? 'Export des listes principales (Excel)' : 'تصدير اللوائح الرئيسية (Excel)'}
                </h3>
                <div className="text-xs text-slate-600 space-y-1">
                  <div>
                    عدد التلاميذ المسجلين حالياً:{' '}
                    <strong className="tabular-nums text-slate-900">
                      {backupData.students.length}
                    </strong>
                  </div>
                  <div>
                    عدد الموظفين والأطر:{' '}
                    <strong className="tabular-nums text-slate-900">
                      {backupData.staffMembers.length}
                    </strong>
                  </div>
                  <div>
                    سجلات غياب الموظفين المحفوظة:{' '}
                    <strong className="tabular-nums text-slate-900">
                      {backupData.staffAbsences.length}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      exportRowsToExcel(
                        backupData.students.map((s, idx) => ({
                          'ر.ت': idx + 1,
                          'رقم مسار': s.massarCode,
                          'النسب': s.lastName,
                          'الاسم': s.firstName,
                          'القسم': s.className,
                          'الوضعية': s.status,
                          'هاتف ولي الأمر': s.guardianPhone,
                          'نقطة المواظبة': s.conductScore,
                        })),
                        'قاعدة_التلاميذ',
                        'لائحة_تلاميذ_المؤسسة.xlsx'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{isFr ? 'Exporter les élèves' : 'تصدير التلاميذ'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => exportStaffToExcel(staffMembers)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>{isFr ? 'Exporter le personnel' : 'تصدير الأساتذة والموظفين'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Reset Controls */}
            <div className="bg-white border border-red-200 rounded p-4 space-y-3">
              <h3 className="font-extrabold text-sm text-red-800 border-b border-red-100 pb-2">
                {isFr ? 'Restauration des paramètres de référence' : 'استعادة الإعدادات والبيانات المرجعية'}
              </h3>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetCalendar();
                    onNotify?.('تمت استعادة المقرر الوزاري 2026/2027 في اليومية السنوية', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Rétablir calendrier officiel' : 'استعادة اليومية السنوية الرسمية'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetCouncils();
                    onNotify?.('تمت استعادة هيكلة مجالس المؤسسة وفق المرسوم 2.02.376', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isFr ? 'Rétablir conseils officiels' : 'استعادة مجالس المؤسسة الرسمية'}</span>
                </button>

                {confirmResetAll ? (
                  <div className="flex items-center gap-2 bg-red-50 border border-red-300 px-3 py-1.5 rounded">
                    <span className="text-xs font-bold text-red-800">
                      {isFr ? 'Rétablir les données par défaut ?' : 'هل أنت متأكد من تصفير جميع البيانات للوضع الافتراضي؟'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onResetAll();
                        setConfirmResetAll(false);
                      }}
                      className="px-2.5 py-1 text-xs font-bold bg-red-600 text-white rounded cursor-pointer"
                    >
                      {isFr ? 'Confirmer' : 'تأكيد إعادة الضبط'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetAll(false)}
                      className="px-2.5 py-1 text-xs font-bold bg-white text-slate-700 border border-slate-300 rounded cursor-pointer"
                    >
                      {isFr ? 'Annuler' : 'إلغاء'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetAll(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isFr ? 'Réinitialisation d\'usine (avec démo)' : 'استعادة البيانات التجريبية الافتراضية'}</span>
                  </button>
                )}

                {/* Clear All Data (Blank Base) */}
                {onClearAllData && (
                  confirmClearAll ? (
                    <div className="flex flex-wrap items-center gap-2 bg-red-100 border-2 border-red-500 p-2.5 rounded">
                      <span className="text-xs font-extrabold text-red-900">
                        {isFr
                          ? 'ATTENTION: Supprimer TOUTES les données (élèves, personnel, absences...) pour avoir une base vierge ?'
                          : '⚠️ تحذير: سيتم حذف كافة التلاميذ والموظفين وسجلات الغياب والأنشطة لتفريغ التطبيق تماماً (نسخة بيضاء خالية) ! هل أنت متأكد؟'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onClearAllData();
                          setConfirmClearAll(false);
                        }}
                        className="px-3 py-1.5 text-xs font-bold bg-red-700 hover:bg-red-800 text-white rounded cursor-pointer shadow-sm"
                      >
                        {isFr ? 'Oui, TOUT supprimer (Base vierge)' : 'نعم، تفريغ كافة البيانات نهائياً'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        className="px-3 py-1.5 text-xs font-bold bg-white text-slate-700 border border-slate-300 rounded cursor-pointer"
                      >
                        {isFr ? 'Annuler' : 'إلغاء'}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded cursor-pointer shadow-sm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Vider toute la base de données (Base vierge)' : 'تفريغ قاعدة البيانات بالكامل (نسخة بيضاء خالية)'}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: المستخدمون والحسابات */}
        {activeTab === 'security' && (
          <div className="space-y-4">
            {/* Developer / Admin Private Expiry & Diagnostics Panel (Protected by password ilyass@1234) */}
            {devUnlocked && (
              <div className="p-4 bg-slate-900 text-slate-100 rounded-lg border border-slate-700 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                  <span className="font-black text-sm text-amber-400">🔒 لوحة الإدارة الفنية والمطور</span>
                  <div className="flex items-center gap-2">
                    {onOpenActivationModal && (
                      <button
                        type="button"
                        onClick={onOpenActivationModal}
                        className="px-2.5 py-1 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer"
                      >
                        تفعيل بكود جديد
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDevUnlocked(false)}
                      className="px-2 py-1 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded cursor-pointer"
                    >
                      إغلاق
                    </button>
                  </div>
                </div>

                {/* بطاقة المطور وحقوق الملكية الفكرية والتأليف */}
                <div className="bg-gradient-to-r from-slate-800 via-slate-800/95 to-slate-850 p-3.5 rounded-lg border border-amber-500/40 shadow-inner flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-400 font-bold text-lg shadow-sm">
                      👑
                    </div>
                    <div>
                      <div className="text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                        المطور والمصمم البرمجي | Concepteur & Développeur
                      </div>
                      <div className="text-sm font-black text-white flex items-center gap-2">
                        <span>مصطفى لعرعري</span>
                        <span className="text-slate-400 text-xs">/</span>
                        <span className="font-mono text-emerald-300">LAARAARI MUSTAPHA</span>
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        جميع الحقوق محفوظة © 2026 — Tous droits réservés
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-[11px] font-bold text-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>نسخة أصلية معتمدة ومحمية</span>
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="bg-slate-800/90 p-3 rounded border border-slate-700 space-y-1">
                    <div className="text-slate-400 text-[11px] font-bold">حالة الصلاحية</div>
                    <div className="font-bold text-emerald-400">الترخيص نشط ومفعّل بالكامل</div>
                    {licenseState.expiresAt && (
                      <div className="text-[11px] text-amber-300 font-mono">
                        الانتهاء: {new Date(licenseState.expiresAt).toLocaleDateString('ar-MA')} ({daysRemaining} يوماً)
                      </div>
                    )}
                  </div>

                  <div className="bg-slate-800/90 p-3 rounded border border-slate-700 space-y-1">
                    <div className="text-slate-400 text-[11px] font-bold">معرف الجهاز (Machine ID)</div>
                    <div className="font-mono text-[11px] truncate text-slate-200" dir="ltr">
                      {licenseState.deviceId || 'غير متاح'}
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyHardwareId()}
                      className="mt-1 px-2.5 py-1 text-[10px] font-bold bg-slate-700 hover:bg-slate-600 text-white rounded cursor-pointer"
                    >
                      نسخ معرف الجهاز
                    </button>
                  </div>

                  <div className="bg-slate-800/90 p-3 rounded border border-slate-700 space-y-1">
                    <div className="text-slate-400 text-[11px] font-bold">معرف الترخيص (ID)</div>
                    <div className="font-mono text-[11px] truncate text-slate-200" dir="ltr">
                      {licenseState.licenseId || 'EDU-ANNUAL-2027'}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Multi-User Roles & Audit Trail */}
            <div className="bg-white border border-slate-300 rounded p-4 space-y-3">
              <h3 className="font-extrabold text-sm text-slate-900 border-b pb-2 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-emerald-700" />
                  <span>حسابات المستخدمين والصلاحيات (تتبع من أنجز العملية في السجلات)</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (devUnlocked) {
                      setDevUnlocked(false);
                    } else {
                      setShowDevPinModal(true);
                    }
                  }}
                  className="text-[12px] text-slate-400 hover:text-slate-800 cursor-pointer p-0.5 rounded transition"
                  title="الإدارة"
                >
                  ⚙️
                </button>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {appUsers.map((u) => {
                  const isActive = u.id === currentUserId;
                  const isSupervisor = u.role === 'الحارس العام';
                  const isDirector = u.role === 'مدير المؤسسة';
                  return (
                    <div
                      key={u.id}
                      className={`p-3 rounded border flex flex-col justify-between gap-2 ${
                        isActive
                          ? 'bg-blue-50 border-blue-500'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <div className="font-extrabold text-xs text-slate-900">{u.fullName}</div>
                          <div className="text-[11px] font-bold text-blue-800">{u.role}</div>
                          <div className="mt-1">
                            {isDirector ? (
                              <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded border border-amber-200">
                                👑 جميع الأقسام (شامل)
                              </span>
                            ) : isSupervisor ? (
                              <span className="text-[10px] font-bold bg-indigo-100 text-indigo-900 px-1.5 py-0.5 rounded border border-indigo-200">
                                📚 {u.assignedClasses && u.assignedClasses.length > 0 ? `${u.assignedClasses.length} قسم مسند` : 'جميع الأقسام'}
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded border border-slate-200">
                                📝 أعمال الكتابة
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingUser(u)}
                          className="p-1 text-slate-500 hover:text-blue-700 hover:bg-slate-200 rounded cursor-pointer transition"
                          title="تعديل الحساب وتعيين الأقسام"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/60">
                        {isActive ? (
                          <span className="px-2 py-0.5 text-[10px] font-extrabold bg-blue-700 text-white rounded">
                            نشط الآن
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onSwitchUser(u.id);
                              onNotify?.(`تم التبديل إلى حساب: ${u.fullName} (${u.role})`, 'info');
                            }}
                            className="px-2.5 py-0.5 text-[10px] font-bold bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer"
                          >
                            دخول
                          </button>
                        )}
                        {appUsers.length > 1 && !isActive && (
                          <button
                            type="button"
                            onClick={() => onDeleteUser(u.id)}
                            className="p-1 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                            title="حذف الحساب"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Editing User Class Permissions Modal / Box */}
              {editingUser && (
                <div className="p-3.5 bg-blue-50/70 border border-blue-300 rounded-lg space-y-3 animate-in fade-in">
                  <div className="flex items-center justify-between border-b border-blue-200 pb-2">
                    <div className="font-extrabold text-xs text-blue-950 flex items-center gap-1.5">
                      <Edit3 className="w-4 h-4 text-blue-700" />
                      <span>تعديل حساب المستخدم وتوزيع الأقسام: {editingUser.fullName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="text-slate-400 hover:text-slate-700 p-0.5"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">الاسم الكامل:</label>
                      <input
                        type="text"
                        value={editingUser.fullName}
                        onChange={(e) => setEditingUser({ ...editingUser, fullName: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">الرتبة / الصفة:</label>
                      <select
                        value={editingUser.role}
                        onChange={(e) => setEditingUser({ ...editingUser, role: e.target.value as UserRole })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded font-bold"
                      >
                        <option value="مدير المؤسسة">مدير المؤسسة</option>
                        <option value="الحارس العام">الحارس العام</option>
                        <option value="الكتابة">الكتابة</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 mb-1">رمز PIN للدخول:</label>
                      <input
                        type="text"
                        maxLength={6}
                        value={editingUser.pin}
                        onChange={(e) => setEditingUser({ ...editingUser, pin: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded font-mono"
                      />
                    </div>
                  </div>

                  {editingUser.role === 'الحارس العام' && (
                    <div className="space-y-2 pt-2 border-t border-blue-200">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-black text-blue-900 flex items-center gap-1">
                          <span>📋 الأقسام المسندة لهذا الحارس العام (ستظهر له هذه الأقسام فقط):</span>
                        </label>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingUser({ ...editingUser, assignedClasses: [...availableClasses] })}
                            className="px-2 py-0.5 text-[10px] font-bold bg-white hover:bg-blue-100 text-blue-800 border border-blue-300 rounded cursor-pointer"
                          >
                            تحديد الكل
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingUser({ ...editingUser, assignedClasses: [] })}
                            className="px-2 py-0.5 text-[10px] font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded cursor-pointer"
                          >
                            إلغاء التحديد
                          </button>
                        </div>
                      </div>

                      {availableClasses.length === 0 ? (
                        <p className="text-xs text-slate-500 italic bg-white p-2 rounded border border-slate-200">
                          لا توجد أقسام مسجلة بعد. قم بتحميل لائحة مسار من الواجهة أولاً لاستخراج الأقسام تلقائياً.
                        </p>
                      ) : (
                        <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2 bg-white rounded border border-blue-200">
                          {availableClasses.map((cls) => {
                            const isAssigned = (editingUser.assignedClasses || []).includes(cls);
                            return (
                              <button
                                key={cls}
                                type="button"
                                onClick={() => {
                                  const current = editingUser.assignedClasses || [];
                                  const next = isAssigned
                                    ? current.filter((c) => c !== cls)
                                    : [...current, cls];
                                  setEditingUser({ ...editingUser, assignedClasses: next });
                                }}
                                className={`px-2.5 py-1 rounded text-xs font-bold border transition cursor-pointer flex items-center gap-1 ${
                                  isAssigned
                                    ? 'bg-blue-700 text-white border-blue-800 shadow-xs'
                                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                                }`}
                              >
                                {isAssigned && <Check className="w-3 h-3" />}
                                <span>{cls}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {editingUser.role === 'مدير المؤسسة' && (
                    <div className="text-xs text-amber-900 bg-amber-50 border border-amber-200 p-2 rounded font-bold">
                      👑 مدير المؤسسة يمتلك صلاحية شاملة وتلقائية للإشراف على جميع الأقسام والمستويات دون قيود.
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-blue-200">
                    <button
                      type="button"
                      onClick={() => setEditingUser(null)}
                      className="px-3 py-1.5 text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateUser?.(editingUser);
                        setEditingUser(null);
                        onNotify?.('تم تحديث بيانات المستخدم وتوزيع الأقسام بنجاح', 'success');
                      }}
                      className="px-3.5 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer flex items-center gap-1"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>حفظ التعديلات</span>
                    </button>
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newUserName.trim()) return;
                  const newUser: AppUser = {
                    id: `USR-${Date.now()}`,
                    fullName: newUserName.trim(),
                    role: newUserRole,
                    pin: newUserPin.trim() || '0000',
                    active: true,
                    assignedClasses: [],
                  };
                  onAddUser(newUser);
                  if (newUserRole === 'الحارس العام') {
                    setEditingUser(newUser);
                  }
                  setNewUserName('');
                  onNotify?.('تمت إضافة حساب مستخدم جديد بنجاح', 'success');
                }}
                className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200"
              >
                <input
                  type="text"
                  value={newUserName}
                  onChange={(e) => setNewUserName(e.target.value)}
                  placeholder="اسم المستخدم الجديد..."
                  className="flex-1 min-w-[160px] px-3 py-1.5 text-xs border border-slate-300 rounded"
                />
                <select
                  value={newUserRole}
                  onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                  className="px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded bg-white"
                >
                  <option value="مدير المؤسسة">مدير المؤسسة</option>
                  <option value="الحارس العام">الحارس العام</option>
                  <option value="الكتابة">الكتابة</option>
                </select>
                <input
                  type="text"
                  maxLength={6}
                  value={newUserPin}
                  onChange={(e) => setNewUserPin(e.target.value)}
                  placeholder="PIN"
                  className="w-20 px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة مستخدم</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 6: الشبكة المحلية (LAN) */}
        {activeTab === 'network' && (
          <div className="bg-white border border-slate-300 rounded p-4 space-y-4">
            <div className="border-b pb-2 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Network className="w-5 h-5 text-blue-700" />
                <h3 className="font-extrabold text-sm text-slate-900">
                  {isFr ? 'Réseau Local (LAN / Multi-Postes)' : 'العمل على الشبكة المحلية (LAN / عدة حواسيب)'}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full ${
                  lanConfigState.mode === 'server' && lanConfigState.isRunning
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                    : lanConfigState.mode === 'client'
                    ? 'bg-indigo-100 text-indigo-800 border border-indigo-300'
                    : 'bg-slate-100 text-slate-700 border border-slate-300'
                }`}>
                  {lanConfigState.mode === 'server' ? '🟢 خادم رئيسي نشط' : lanConfigState.mode === 'client' ? '🔗 حاسوب فرعي متصل' : '💻 حاسوب مستقل'}
                </span>
              </div>
            </div>

            {/* Mode Selector Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {/* 1. Standalone */}
              <div
                onClick={() => setLanConfigState((prev) => ({ ...prev, mode: 'standalone' }))}
                className={`p-3.5 rounded-lg border-2 cursor-pointer transition ${
                  lanConfigState.mode === 'standalone'
                    ? 'border-blue-600 bg-blue-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-black text-xs text-slate-900 mb-1">
                  <Laptop className="w-4 h-4 text-slate-700" />
                  <span>1. حاسوب مستقل (وضع عادي)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  التطبيق يعمل محلياً بقاعدة بياناته المستقلة على هذا الحاسوب دون مشاركة عبر الشبكة.
                </p>
              </div>

              {/* 2. Server */}
              <div
                onClick={() => setLanConfigState((prev) => ({ ...prev, mode: 'server' }))}
                className={`p-3.5 rounded-lg border-2 cursor-pointer transition ${
                  lanConfigState.mode === 'server'
                    ? 'border-emerald-600 bg-emerald-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-black text-xs text-emerald-950 mb-1">
                  <Server className="w-4 h-4 text-emerald-700" />
                  <span>2. حاسوب رئيسي (خادم مشاركة)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  مشاركة قاعدة البيانات المدرسية مع باقي حواسيب الإدارة والحراس العامين على نفس شبكة المؤسسة.
                </p>
              </div>

              {/* 3. Client */}
              <div
                onClick={() => setLanConfigState((prev) => ({ ...prev, mode: 'client' }))}
                className={`p-3.5 rounded-lg border-2 cursor-pointer transition ${
                  lanConfigState.mode === 'client'
                    ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 font-black text-xs text-indigo-950 mb-1">
                  <Wifi className="w-4 h-4 text-indigo-700" />
                  <span>3. حاسوب فرعي (متصل بالخادم)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  الاتصال بالحاسوب الرئيسي وقراءة/كتابة البيانات مباشرة وبشكل لحظي وتزامني.
                </p>
              </div>
            </div>

            {/* Details depending on mode */}
            {lanConfigState.mode === 'server' && (
              <div className="p-4 bg-emerald-50 border border-emerald-300 rounded-lg space-y-4">
                <div className="font-bold text-xs text-emerald-900">
                  معلومات الاتصال بالحاسوب الرئيسي:
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="bg-white px-3 py-1.5 rounded border border-emerald-400 font-mono font-bold text-emerald-900 flex items-center gap-2">
                    <span>عنوان IP المحلي:</span>
                    <span className="text-sm font-black">{lanConfigState.localIp}</span>
                  </div>
                  <div className="bg-white px-3 py-1.5 rounded border border-emerald-400 font-mono font-bold text-emerald-900 flex items-center gap-2">
                    <span>المنفذ (Port):</span>
                    <span className="text-sm font-black">{lanConfigState.port}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText?.(`${lanConfigState.localIp}:${lanConfigState.port}`);
                      onNotify?.('تم نسخ عنوان الخادم إلى الحافظة', 'success');
                    }}
                    className="px-2.5 py-1.5 bg-white hover:bg-emerald-100 text-emerald-900 rounded border border-emerald-400 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ العنوان</span>
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800">
                  💡 أدخل عنوان IP أعلاه في الحواسيب الفرعية لمكاتب الحراسة العامة للاتصال والتزامن اللحظي.
                </p>

                {/* Phone/Mobile QR Access Section */}
                {lanConfigState.isRunning && lanConfigState.localIp && (
                  <div className="mt-3 p-4 bg-white border-2 border-emerald-400 rounded-lg space-y-3">
                    <div className="flex items-center gap-2 font-black text-xs text-emerald-900 border-b border-emerald-200 pb-2">
                      <Smartphone className="w-4 h-4 text-emerald-700" />
                      <span>📱 الدخول من الهاتف عبر الشبكة المحلية</span>
                    </div>
                    <div className="flex flex-col md:flex-row items-center gap-4">
                      {/* QR Code */}
                      <div className="flex flex-col items-center gap-2">
                        <div className="bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
                          {settingsQrImage ? (
                            <img src={settingsQrImage} alt="QR Code" width={200} height={200} style={{ imageRendering: 'pixelated' }} />
                          ) : (
                            <div style={{ width: 200, height: 200, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999', fontSize: 13 }}>
                              جاري تحميل QR...
                            </div>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 font-bold">
                          امسح بكاميرا الهاتف
                        </span>
                      </div>
                      {/* Instructions */}
                      <div className="flex-1 space-y-2 text-xs text-slate-700">
                        <div className="font-black text-emerald-900 text-sm mb-2">
                          كيفية الدخول من الهاتف:
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0">1</span>
                          <span>تأكد أن الهاتف متصل بـ <strong>نفس شبكة WiFi</strong> الخاصة بالمؤسسة</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0">2</span>
                          <span>امسح رمز QR بكاميرا الهاتف أو أدخل الرابط يدوياً في المتصفح</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <span className="bg-emerald-700 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0">3</span>
                          <span>سجّل الدخول بالرمز السري (PIN) كما في التطبيق</span>
                        </div>
                        {/* URL to copy */}
                        <div className="mt-2 flex items-center gap-2">
                          <div className="flex-1 bg-emerald-50 px-3 py-2 rounded border border-emerald-300 font-mono font-black text-emerald-900 text-sm text-center select-all" dir="ltr">
                            http://{lanConfigState.localIp}:{lanConfigState.port}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText?.(`http://${lanConfigState.localIp}:${lanConfigState.port}`);
                              onNotify?.('تم نسخ رابط الهاتف إلى الحافظة', 'success');
                            }}
                            className="px-2.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs font-bold cursor-pointer flex items-center gap-1"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>نسخ</span>
                          </button>
                        </div>
                      </div>
                    </div>
                    <p className="text-[10px] text-amber-700 bg-amber-50 px-3 py-1.5 rounded border border-amber-200 font-bold">
                      ⚠️ يجب أن يكون الهاتف والحاسوب على نفس الشبكة المحلية (WiFi). الحارس العام يرى فقط الأقسام المخصصة له.
                    </p>
                  </div>
                )}
              </div>
            )}

            {lanConfigState.mode === 'client' && (
              <div className="p-4 bg-indigo-50 border border-indigo-300 rounded-lg space-y-3">
                <div className="font-bold text-xs text-indigo-900">
                  إعدادات الاتصال بالحاسوب الرئيسي:
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">
                      عنوان IP للحاسوب الرئيسي:
                    </label>
                    <input
                      type="text"
                      value={lanConfigState.serverHost}
                      onChange={(e) => setLanConfigState((prev) => ({ ...prev, serverHost: e.target.value.trim() }))}
                      placeholder="مثال: 192.168.1.15"
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-indigo-400 rounded"
                    />
                  </div>
                  <div className="w-24">
                    <label className="block text-[11px] font-bold text-indigo-950 mb-1">
                      المنفذ:
                    </label>
                    <input
                      type="number"
                      value={lanConfigState.port}
                      onChange={(e) => setLanConfigState((prev) => ({ ...prev, port: Number(e.target.value) || 4545 }))}
                      className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-indigo-400 rounded"
                    />
                  </div>
                  <div className="pt-5">
                    <button
                      type="button"
                      disabled={lanLoading || !lanConfigState.serverHost}
                      onClick={async () => {
                        if (!window.mouainDesktop?.lanTestConnection) return;
                        setLanLoading(true);
                        setLanTestFeedback(null);
                        try {
                          const res = await window.mouainDesktop.lanTestConnection(lanConfigState.serverHost, lanConfigState.port);
                          if (res.success) {
                            setLanTestFeedback('✅ الاتصال بالحاسوب الرئيسي ناجح ومستقر!');
                            onNotify?.('الاتصال بالحاسوب الرئيسي ناجح!', 'success');
                          } else {
                            setLanTestFeedback(`❌ ${res.error || 'فشل الاتصال'}`);
                          }
                        } catch (err: any) {
                          setLanTestFeedback(`❌ خطأ: ${err.message}`);
                        } finally {
                          setLanLoading(false);
                        }
                      }}
                      className="px-3 py-1.5 bg-indigo-700 hover:bg-indigo-800 text-white rounded text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      {lanLoading ? 'جاري الفحص...' : '🔍 اختبار الاتصال'}
                    </button>
                  </div>
                </div>
                {lanTestFeedback && (
                  <div className="text-xs font-bold pt-1">
                    {lanTestFeedback}
                  </div>
                )}
              </div>
            )}

            {/* Save button for LAN */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                disabled={lanLoading}
                onClick={async () => {
                  if (!window.mouainDesktop?.lanSetConfig) return;
                  setLanLoading(true);
                  try {
                    const res = await window.mouainDesktop.lanSetConfig({
                      mode: lanConfigState.mode,
                      serverHost: lanConfigState.serverHost,
                      port: lanConfigState.port,
                    });
                    if (res.success) {
                      setLanConfigState(res.config);
                      onNotify?.('تم حفظ وتطبيق إعدادات الشبكة بنجاح', 'success');
                    } else {
                      onNotify?.(`خطأ: ${res.error}`, 'info');
                    }
                  } catch (err: any) {
                    onNotify?.(`خطأ في تطبيق إعدادات الشبكة: ${err.message}`, 'info');
                  } finally {
                    setLanLoading(false);
                  }
                }}
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded cursor-pointer transition flex items-center gap-1.5"
              >
                <Save className="w-4 h-4" />
                <span>تطبيق وحفظ إعدادات الشبكة</span>
              </button>
            </div>
          </div>
        )}
        {/* Developer PIN Verification Modal */}
        {showDevPinModal && (
          <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/60 p-4 animate-in fade-in duration-150">
            <div className="bg-white rounded-lg p-5 w-full max-w-sm border border-slate-400 shadow-2xl space-y-3 text-right">
              <div className="font-black text-sm text-slate-900 flex items-center justify-between border-b pb-2">
                <span>🔒 التحقق الإداري</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowDevPinModal(false);
                    setDevPinInput('');
                    setDevPinError(false);
                  }}
                  className="text-slate-400 hover:text-slate-700 text-sm font-bold"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-slate-600">أدخل رمز الحماية الخاص بالإدارة:</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (devPinInput === 'ilyass@1234' || devPinInput === 'laaraari') {
                    setDevUnlocked(true);
                    setShowDevPinModal(false);
                    setDevPinInput('');
                    setDevPinError(false);
                  } else {
                    setDevPinError(true);
                  }
                }}
                className="space-y-3"
              >
                <input
                  type="password"
                  value={devPinInput}
                  onChange={(e) => {
                    setDevPinInput(e.target.value);
                    setDevPinError(false);
                  }}
                  placeholder="••••"
                  className="w-full px-3 py-2 border border-slate-300 rounded text-center text-lg font-mono tracking-widest font-bold focus:border-blue-600 focus:outline-none"
                  autoFocus
                />
                {devPinError && <div className="text-xs text-red-600 font-bold">الرمز السري غير صحيح!</div>}
                <div className="flex items-center justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => {
                      setShowDevPinModal(false);
                      setDevPinInput('');
                      setDevPinError(false);
                    }}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs"
                  >
                    تأكيد
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
