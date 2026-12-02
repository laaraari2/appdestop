import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Edit,
  FileSpreadsheet,
  FileText,
  Filter,
  Phone,
  PhoneCall,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  Users,
  X,
  BookOpen,
  MessageCircle,
  Camera,
  Upload,
  Eye,
  Paperclip,
  Smartphone,
  QrCode,
  Loader2,
} from 'lucide-react';
import { generateQRCodeDataURL } from '../../utils/qrcode';
import type {
  BehaviorCategory,
  BehaviorType,
  SchoolInfo,
  Student,
  StudentBehaviorRecord,
} from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import {
  buildMoroccanAdministrativeHeader,
  exportElementToPdf,
  printDocument,
  triggerDirectBrowserPrint,
} from '../../utils/printUtils';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from '../../utils/moroccanEmblem';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';
import { FEATURES } from '../../config/buildConfig';

interface BehaviorRegisterModalProps {
  students: Student[];
  records: StudentBehaviorRecord[];
  schoolInfo: SchoolInfo;
  initialStudent?: Student | null;
  onAddRecord: (record: StudentBehaviorRecord) => void;
  onEditRecord: (record: StudentBehaviorRecord) => void;
  onDeleteRecord: (id: string) => void;
  onOpenEntryPermission?: (student: Student) => void;
  onClose: () => void;
}

const BEHAVIOR_TYPES: BehaviorType[] = [
  'مخالفة',
  'إنذار',
  'توبيخ',
  'التزام',
  'مجلس انضباط',
  'استدعاء ولي الأمر',
];

const BEHAVIOR_CATEGORIES: BehaviorCategory[] = [
  'عرقلة الدرس',
  'عدم إحضار المقرر أو الدفتر',
  'عدم كتابة الدرس أثناء الحصة',
  'عدم إنجاز التمرين',
  'شجار / عنف',
  'هندام غير لائق',
  'إتلاف ممتلكات',
  'استخدام الهاتف',
  'أخرى',
];

const SUBJECTS_LIST = [
  'الرياضيات',
  'اللغة العربية',
  'اللغة الفرنسية',
  'علوم الحياة والأرض',
  'الفيزياء والكيمياء',
  'الاجتماعيات',
  'التربية الإسلامية',
  'اللغة الإنجليزية',
  'المعلوميات',
  'الفلسفة',
  'التربية البدنية',
  'أخرى',
];

const ACADEMIC_MONTHS = [
  { key: '2026-09', label: 'شتنبر 2026', labelFr: 'Septembre 2026' },
  { key: '2026-10', label: 'أكتوبر 2026', labelFr: 'Octobre 2026' },
  { key: '2026-11', label: 'نونبر 2026', labelFr: 'Novembre 2026' },
  { key: '2026-12', label: 'دجنبر 2026', labelFr: 'Décembre 2026' },
  { key: '2027-01', label: 'يناير 2027', labelFr: 'Janvier 2027' },
  { key: '2027-02', label: 'فبراير 2027', labelFr: 'Février 2027' },
  { key: '2027-03', label: 'مارس 2027', labelFr: 'Mars 2027' },
  { key: '2027-04', label: 'أبريل 2027', labelFr: 'Avril 2027' },
  { key: '2027-05', label: 'ماي 2027', labelFr: 'Mai 2027' },
  { key: '2027-06', label: 'يونيو 2027', labelFr: 'Juin 2027' },
];

export const BehaviorRegisterModal: React.FC<BehaviorRegisterModalProps> = ({
  students,
  records,
  schoolInfo,
  initialStudent,
  onAddRecord,
  onEditRecord,
  onDeleteRecord,
  onOpenEntryPermission,
  onClose,
}) => {
  const { language } = useLanguage();
  const isFr = language === 'fr';

  // Current YYYY-MM
  const currentMonthKey = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  // Month navigation state ('الكل' or 'YYYY-MM')
  const [selectedMonth, setSelectedMonth] = useState<string>(
    ACADEMIC_MONTHS.some((m) => m.key === currentMonthKey) ? currentMonthKey : 'الكل'
  );

  // Filters state
  const classes = useMemo(
    () => ['الكل', ...Array.from(new Set(students.map((s) => s.className)))],
    [students]
  );
  const [selectedClass, setSelectedClass] = useState<string>(
    initialStudent ? initialStudent.className : 'الكل'
  );
  const [selectedType, setSelectedType] = useState<string>('الكل');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [searchQuery, setSearchQuery] = useState<string>(
    initialStudent ? initialStudent.massarCode : ''
  );

  // Form modal state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(Boolean(initialStudent));
  const [editingRecord, setEditingRecord] = useState<StudentBehaviorRecord | null>(null);

  // Commitment Preview Modal state
  const [commitmentToPreview, setCommitmentToPreview] = useState<StudentBehaviorRecord | null>(null);
  const commitmentSheetRef = useRef<HTMLDivElement>(null);

  // Draft form data
  const [formStudentId, setFormStudentId] = useState<string>(
    initialStudent?.id ?? students[0]?.id ?? ''
  );
  const [formDate, setFormDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [formTime, setFormTime] = useState<string>('08:30 - 09:30');
  const [formSubject, setFormSubject] = useState<string>('الرياضيات');
  const [formCustomSubject, setFormCustomSubject] = useState<string>('');
  const [formType, setFormType] = useState<BehaviorType>('مخالفة');
  const [formCategory, setFormCategory] = useState<BehaviorCategory>('عرقلة الدرس');
  const [formCustomCategory, setFormCustomCategory] = useState<string>('');
  const [formDescription, setFormDescription] = useState<string>('');
  const [formReportedBy, setFormReportedBy] = useState<string>('');
  const [formReportAttachment, setFormReportAttachment] = useState<string>('');
  const [previewAttachmentUrl, setPreviewAttachmentUrl] = useState<string | null>(null);
  const [showPhoneScanModal, setShowPhoneScanModal] = useState<boolean>(false);
  const [phoneScanSessionId, setPhoneScanSessionId] = useState<string>('');
  const [phoneScanUrl, setPhoneScanUrl] = useState<string>('');
  const [phoneScanQrImage, setPhoneScanQrImage] = useState<string>('');
  const [isWaitingPhoneScan, setIsWaitingPhoneScan] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [formGuardianNotified, setFormGuardianNotified] = useState<boolean>(false);
  const [formNotificationMethod, setFormNotificationMethod] = useState<
    'اتصال هاتفي' | 'حضور مباشر' | 'استدعاء كتابي' | 'رسالة WhatsApp'
  >('اتصال هاتفي');
  const [formCommitmentSigner, setFormCommitmentSigner] = useState<
    'التلميذ فقط' | 'ولي الأمر والتلميذ' | 'التزام مصادق عليه (المقاطعة)'
  >('ولي الأمر والتلميذ');
  const [formCommitmentStatus, setFormCommitmentStatus] = useState<
    'في انتظار التوقيع' | 'تم التوقيع والإرجاع'
  >('في انتظار التوقيع');
  const [formNotes, setFormNotes] = useState<string>('');

  // Selected student object for the form
  const selectedFormStudent = useMemo(
    () => students.find((s) => s.id === formStudentId) ?? students[0] ?? null,
    [students, formStudentId]
  );

  // Start Phone Scanner Session
  const handleStartPhoneScan = async () => {
    const sId = `scan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    setPhoneScanSessionId(sId);
    setIsWaitingPhoneScan(true);

    let host = '';
    let port = '4545';

    if (window.mouainDesktop?.lanGetConfig) {
      try {
        const cfg = await window.mouainDesktop.lanGetConfig();
        if (cfg?.localIp && cfg.localIp !== '127.0.0.1') host = cfg.localIp;
        if (cfg?.port) port = String(cfg.port);
      } catch {}
    }

    if (!host && window.location.hostname && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
      host = window.location.hostname;
    }

    if (!host) {
      host = '192.168.1.6'; // fallback to current machine LAN IP
    }

    const stName = selectedFormStudent ? `${selectedFormStudent.lastName} ${selectedFormStudent.firstName}` : '';
    const stClass = selectedFormStudent?.className || '';
    const scanLink = `http://${host}:${port}/scan?session=${sId}&student=${encodeURIComponent(stName)}&class=${encodeURIComponent(stClass)}`;
    
    setPhoneScanUrl(scanLink);
    // Generate QR code image using library
    const qrImg = await generateQRCodeDataURL(scanLink, 280);
    setPhoneScanQrImage(qrImg);
    setShowPhoneScanModal(true);
  };

  // Listen / Poll for phone scan completion
  React.useEffect(() => {
    if (!showPhoneScanModal || !phoneScanSessionId) return;

    // 1. Electron IPC event listener
    let unbindIpc: (() => void) | undefined;
    if (window.mouainDesktop?.onScanReceived) {
      unbindIpc = window.mouainDesktop.onScanReceived((data) => {
        if (data.sessionId === phoneScanSessionId && data.image) {
          setFormReportAttachment(data.image);
          setIsWaitingPhoneScan(false);
          setShowPhoneScanModal(false);
        }
      });
    }

    // 2. HTTP Polling Fallback (works in both Electron and Browser)
    const pollTimer = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/scan/check?sessionId=${phoneScanSessionId}`);
        if (res.ok) {
          const json = await res.json();
          if (json.success && json.image) {
            setFormReportAttachment(json.image);
            setIsWaitingPhoneScan(false);
            setShowPhoneScanModal(false);
          }
        }
      } catch {}
    }, 1500);

    return () => {
      if (unbindIpc) unbindIpc();
      window.clearInterval(pollTimer);
    };
  }, [showPhoneScanModal, phoneScanSessionId]);

  // Handle month navigation (previous / next)
  const handlePrevMonth = () => {
    const idx = ACADEMIC_MONTHS.findIndex((m) => m.key === selectedMonth);
    if (idx > 0) {
      setSelectedMonth(ACADEMIC_MONTHS[idx - 1].key);
    } else if (idx === -1) {
      setSelectedMonth(ACADEMIC_MONTHS[0].key);
    }
  };

  const handleNextMonth = () => {
    const idx = ACADEMIC_MONTHS.findIndex((m) => m.key === selectedMonth);
    if (idx >= 0 && idx < ACADEMIC_MONTHS.length - 1) {
      setSelectedMonth(ACADEMIC_MONTHS[idx + 1].key);
    } else if (idx === -1) {
      setSelectedMonth(ACADEMIC_MONTHS[ACADEMIC_MONTHS.length - 1].key);
    }
  };

  const openAddModal = (student?: Student) => {
    setEditingRecord(null);
    if (student) {
      setFormStudentId(student.id);
    } else if (students.length > 0 && !formStudentId) {
      setFormStudentId(students[0].id);
    }
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormTime('08:30 - 09:30');
    setFormSubject('الرياضيات');
    setFormCustomSubject('');
    setFormType('مخالفة');
    setFormCategory('عرقلة الدرس');
    setFormCustomCategory('');
    setFormDescription('');
    setFormReportedBy('');
    setFormReportAttachment('');
    setFormGuardianNotified(false);
    setFormNotificationMethod('اتصال هاتفي');
    setFormCommitmentSigner('ولي الأمر والتلميذ');
    setFormCommitmentStatus('في انتظار التوقيع');
    setFormNotes('');
    setIsFormOpen(true);
  };

  const openEditModal = (rec: StudentBehaviorRecord) => {
    setEditingRecord(rec);
    setFormStudentId(rec.studentId);
    setFormDate(rec.date);
    setFormTime(rec.time ?? '08:30 - 09:30');
    
    // Check if subject is in standard list
    if (rec.subject && SUBJECTS_LIST.includes(rec.subject)) {
      setFormSubject(rec.subject);
      setFormCustomSubject('');
    } else if (rec.subject) {
      setFormSubject('أخرى');
      setFormCustomSubject(rec.subject);
    } else {
      setFormSubject('الرياضيات');
      setFormCustomSubject('');
    }

    setFormType(rec.type);

    // Check if category is in standard list
    if (rec.category && BEHAVIOR_CATEGORIES.includes(rec.category)) {
      setFormCategory(rec.category);
      setFormCustomCategory('');
    } else if (rec.category) {
      setFormCategory('أخرى');
      setFormCustomCategory(rec.category);
    } else {
      setFormCategory('عرقلة الدرس');
      setFormCustomCategory('');
    }

    setFormDescription(rec.description);
    setFormReportedBy(rec.reportedBy);
    setFormReportAttachment(rec.reportAttachment || '');
    setFormGuardianNotified(Boolean(rec.guardianNotified));
    setFormNotificationMethod((rec.notificationMethod as any) || 'اتصال هاتفي');
    setFormCommitmentSigner(rec.commitmentSigner || 'ولي الأمر والتلميذ');
    setFormCommitmentStatus(rec.commitmentStatus || 'في انتظار التوقيع');
    setFormNotes(rec.notes ?? '');
    setIsFormOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFormStudent) return;

    // Resolve final subject and category
    const finalSubject = formSubject === 'أخرى' 
      ? (formCustomSubject.trim() || 'أخرى')
      : formSubject;

    const finalCategory = (formCategory === 'أخرى'
      ? (formCustomCategory.trim() || 'أخرى')
      : formCategory) as BehaviorCategory;

    if (editingRecord) {
      const updated: StudentBehaviorRecord = {
        ...editingRecord,
        studentId: selectedFormStudent.id,
        studentName: `${selectedFormStudent.lastName} ${selectedFormStudent.firstName}`,
        massarCode: selectedFormStudent.massarCode,
        className: selectedFormStudent.className,
        date: formDate,
        time: formTime.trim() || undefined,
        subject: finalSubject.trim() || undefined,
        type: formType,
        category: finalCategory,
        description: formDescription.trim(),
        reportedBy: formReportedBy.trim() || (isFr ? 'Surveillant Général' : 'الحارس العام'),
        reportAttachment: formReportAttachment.trim() || undefined,
        guardianNotified: formGuardianNotified,
        notificationMethod: formGuardianNotified ? formNotificationMethod : undefined,
        commitmentSigner: formType === 'التزام' ? formCommitmentSigner : undefined,
        commitmentStatus: formType === 'التزام' ? formCommitmentStatus : undefined,
        notes: formNotes.trim() || undefined,
      };
      onEditRecord(updated);

      if (formType === 'التزام') {
        setCommitmentToPreview(updated);
      }
    } else {
      const newRec: StudentBehaviorRecord = {
        id: `beh_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        studentId: selectedFormStudent.id,
        studentName: `${selectedFormStudent.lastName} ${selectedFormStudent.firstName}`,
        massarCode: selectedFormStudent.massarCode,
        className: selectedFormStudent.className,
        date: formDate,
        time: formTime.trim() || undefined,
        subject: finalSubject.trim() || undefined,
        type: formType,
        category: finalCategory,
        description: formDescription.trim(),
        reportedBy: formReportedBy.trim() || (isFr ? 'Surveillant Général' : 'الحارس العام'),
        reportAttachment: formReportAttachment.trim() || undefined,
        guardianNotified: formGuardianNotified,
        notificationMethod: formGuardianNotified ? formNotificationMethod : undefined,
        commitmentSigner: formType === 'التزام' ? formCommitmentSigner : undefined,
        commitmentStatus: formType === 'التزام' ? formCommitmentStatus : undefined,
        notes: formNotes.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      onAddRecord(newRec);

      // Make sure the new record is visible immediately in the table!
      const recMonth = formDate.substring(0, 7);
      if (selectedMonth !== 'الكل' && selectedMonth !== recMonth) {
        setSelectedMonth(recMonth);
      }
      if (selectedClass !== 'الكل' && selectedClass !== selectedFormStudent.className) {
        setSelectedClass('الكل');
      }
      setSelectedType('الكل');
      setSelectedCategory('الكل');
      setSearchQuery('');

      if (formType === 'التزام') {
        setCommitmentToPreview(newRec);
      }
    }
    setIsFormOpen(false);
  };

  // WhatsApp Messaging Helper
  const handleSendWhatsApp = (rec: StudentBehaviorRecord) => {
    const student = students.find((s) => s.id === rec.studentId);
    const phone = student?.guardianPhone;
    if (!phone || !phone.trim()) {
      alert(isFr ? 'Aucun numéro de téléphone tuteur enregistré pour cet élève.' : 'لا يوجد رقم هاتف مسجل لولي أمر هذا التلميذ.');
      return;
    }

    const schoolName = schoolInfo.institution || 'المؤسسة';
    let text = `السلام عليكم ورحمة الله،
من إدارة ${schoolName} (الحراسة العامة للخارجية).
نحيطكم علماً بخصوص التلميذ(ة): ${rec.studentName} (القسم: ${rec.className})، أنه تم تسجيل الملاحظة التالية:
- الواقعة: [${rec.category}] بتاريخ ${rec.date} ${rec.subject ? `(حصة: ${rec.subject})` : ''}
${rec.description ? `- التفاصيل: ${rec.description}\n` : ''}`;

    if (rec.type === 'استدعاء ولي الأمر') {
      text += `\n*المرجو منكم التفضل بالحضور إلى مكتب الحراسة العامة في أقرب وقت لأمر يهم تمدرس وانضباط المعني بالأمر.*`;
    } else if (rec.type === 'التزام') {
      text += `\n*يرجى التفضل بزيارة المؤسسة لتوقيع الالتزام والانضباط وحسن السير.*`;
    } else {
      text += `\n*نرجو منكم تنبيه المعني بالأمر وحثه على الجدية والانضباط التام داخل الفصل.*`;
    }
    text += `\n\nوشكراً جزيلاً لتعاونكم.`;

    const clean = phone.replace(/\D/g, '');
    let formatted = clean;
    if (clean.startsWith('0')) {
      formatted = '212' + clean.slice(1);
    } else if (!clean.startsWith('212')) {
      formatted = '212' + clean;
    }

    const waUrl = `https://wa.me/${formatted}?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank');

    if (!rec.guardianNotified) {
      onEditRecord({
        ...rec,
        guardianNotified: true,
        notificationMethod: 'رسالة WhatsApp',
      });
    }
  };

  // Toggle commitment status (Signed vs Pending)
  const handleToggleCommitmentStatus = (rec: StudentBehaviorRecord) => {
    const nextStatus =
      rec.commitmentStatus === 'تم التوقيع والإرجاع'
        ? 'في انتظار التوقيع'
        : 'تم التوقيع والإرجاع';
    onEditRecord({
      ...rec,
      commitmentStatus: nextStatus,
    });
  };

  // Direct Print from Preview Modal
  const handlePrintCommitmentDirect = () => {
    if (!commitmentSheetRef.current) return;
    if (typeof window !== 'undefined' && window.mouainDesktop?.print) {
      window.mouainDesktop.print({
        landscape: false,
        html: commitmentSheetRef.current.outerHTML,
      });
    } else {
      triggerDirectBrowserPrint(false, commitmentSheetRef.current.outerHTML);
    }
  };

  // Direct PDF Export from Preview Modal
  const handleExportCommitmentPdf = () => {
    if (!commitmentSheetRef.current || !commitmentToPreview) return;
    void exportElementToPdf(
      commitmentSheetRef.current,
      `التزام_انضباطي_${commitmentToPreview.studentName}`,
      { landscape: false }
    );
  };

  // Filtered and sorted records (Newest at top)
  const filteredRecords = useMemo(() => {
    return records
      .filter((rec) => {
        if (selectedMonth !== 'الكل') {
          if (!rec.date.startsWith(selectedMonth)) return false;
        }
        if (selectedClass !== 'الكل' && rec.className !== selectedClass) return false;
        if (selectedType !== 'الكل' && rec.type !== selectedType) return false;
        if (selectedCategory !== 'الكل' && rec.category !== selectedCategory) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase().trim();
          const matchName = rec.studentName.toLowerCase().includes(q);
          const matchMassar = rec.massarCode.toLowerCase().includes(q);
          const matchDesc = rec.description.toLowerCase().includes(q);
          const matchReported = rec.reportedBy.toLowerCase().includes(q);
          const matchSubject = rec.subject?.toLowerCase().includes(q);
          if (!matchName && !matchMassar && !matchDesc && !matchReported && !matchSubject) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const keyA = `${a.date} ${a.time || ''} ${a.createdAt || ''}`;
        const keyB = `${b.date} ${b.time || ''} ${b.createdAt || ''}`;
        return keyB.localeCompare(keyA);
      });
  }, [records, selectedMonth, selectedClass, selectedType, selectedCategory, searchQuery]);

  // Stats KPIs (based on currently selected month or all)
  const stats = useMemo(() => {
    const scopeRecords =
      selectedMonth === 'الكل'
        ? records
        : records.filter((r) => r.date.startsWith(selectedMonth));

    const total = scopeRecords.length;
    const infractions = scopeRecords.filter((r) => r.type === 'مخالفة').length;
    const notified = scopeRecords.filter((r) => r.guardianNotified).length;
    const commitments = scopeRecords.filter((r) => r.type === 'التزام').length;
    return { total, infractions, notified, commitments };
  }, [records, selectedMonth]);

  // Type Badge helper
  const renderTypeBadge = (type: BehaviorType) => {
    switch (type) {
      case 'مخالفة':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
            <AlertCircle className="w-3 h-3 text-amber-700" />
            {type}
          </span>
        );
      case 'إنذار':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-orange-100 text-orange-950 border border-orange-300">
            <AlertTriangle className="w-3 h-3 text-orange-700" />
            {type}
          </span>
        );
      case 'توبيخ':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-red-100 text-red-900 border border-red-300">
            <AlertCircle className="w-3 h-3 text-red-700" />
            {type}
          </span>
        );
      case 'استدعاء ولي الأمر':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-purple-100 text-purple-950 border border-purple-300">
            <Users className="w-3 h-3 text-purple-700" />
            {type}
          </span>
        );
      case 'التزام':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-blue-100 text-blue-950 border border-blue-300">
            <FileText className="w-3 h-3 text-blue-700" />
            {type}
          </span>
        );
      case 'مجلس انضباط':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-rose-200 text-rose-950 border border-rose-400">
            <UserCheck className="w-3 h-3 text-rose-800" />
            {type}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
            {type}
          </span>
        );
    }
  };

  // Export to Excel
  const handleExportExcel = () => {
    const rows = filteredRecords.map((r, idx) => ({
      [isFr ? 'N°' : 'الرقم']: idx + 1,
      [isFr ? 'Date' : 'التاريخ']: r.date,
      [isFr ? 'Horaire' : 'التوقيت']: r.time || '',
      [isFr ? 'Matière' : 'المادة']: r.subject || '',
      [isFr ? 'Élève' : 'اسم التلميذ']: r.studentName,
      [isFr ? 'Code Massar' : 'رقم مسار']: r.massarCode,
      [isFr ? 'Classe' : 'القسم']: r.className,
      [isFr ? 'Type' : 'نوع الإجراء']: r.type,
      [isFr ? 'Catégorie' : 'التصنيف']: r.category,
      [isFr ? 'Description' : 'الواقعة']: r.description,
      [isFr ? 'Signalé par' : 'المبلّغ']: r.reportedBy,
      [isFr ? 'Tuteur informé ?' : 'إخبار ولي الأمر']: r.guardianNotified ? `نعم (${r.notificationMethod || 'اتصال'})` : 'لا',
      [isFr ? 'Statut Engagement' : 'حالة الالتزام']: r.type === 'التزام' ? `${r.commitmentSigner || ''} - ${r.commitmentStatus || ''}` : '-',
      [isFr ? 'Notes' : 'ملاحظات']: r.notes ?? '',
    }));
    exportRowsToExcel(
      rows,
      isFr ? 'Registre_Discipline' : 'سجل_المواظبة_والسلوك',
      isFr ? 'Registre_Discipline_Eleves.xlsx' : 'سجل_المواظبة_والسلوك_للتلاميذ.xlsx'
    );
  };

  // Print Table Register
  const handlePrintRegister = () => {
    const headerHtml = buildMoroccanAdministrativeHeader(
      isFr ? 'REGISTRE DE DISCIPLINE ET DE COMPORTEMENT' : 'سجل تتبع المواظبة والسلوك المدرسي',
      { schoolInfo, language: isFr ? 'fr' : 'ar' }
    );

    const rowsHtml = filteredRecords
      .map(
        (r, i) => `
        <tr style="border-bottom: 1px solid #cbd5e1; font-size: 11.5px;">
          <td style="padding: 6px; text-align: center;">${i + 1}</td>
          <td style="padding: 6px; text-align: center; white-space: nowrap;">${r.date}<br><small style="color: #64748b;">${r.time || ''}</small></td>
          <td style="padding: 6px; font-weight: bold;">${r.studentName}</td>
          <td style="padding: 6px; text-align: center; font-family: monospace;">${r.massarCode}</td>
          <td style="padding: 6px; text-align: center;">${r.className}</td>
          <td style="padding: 6px; text-align: center; font-weight: bold;">${r.subject || '-'}</td>
          <td style="padding: 6px; text-align: center; font-weight: bold;">${r.type}</td>
          <td style="padding: 6px; text-align: center;">${r.category}</td>
          <td style="padding: 6px;">${r.description}</td>
          <td style="padding: 6px; text-align: center;">${r.guardianNotified ? `✓ ${r.notificationMethod || ''}` : '✗'}</td>
          <td style="padding: 6px; text-align: center;">${r.reportedBy}</td>
        </tr>
      `
      )
      .join('');

    const monthLabel =
      selectedMonth === 'الكل'
        ? isFr
          ? 'Tous les mois'
          : 'جميع الشهور'
        : ACADEMIC_MONTHS.find((m) => m.key === selectedMonth)?.label || selectedMonth;

    const contentHtml = `
      ${headerHtml}
      <div style="font-family: 'Segoe UI', Tahoma, Arial, sans-serif; margin-top: 15px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 13px; font-weight: bold;">
          <div>${isFr ? `Mois : ${monthLabel} | Classe : ${selectedClass}` : `الشهر: ${monthLabel} | القسم: ${selectedClass}`}</div>
          <div>${isFr ? `Total : ${filteredRecords.length}` : `مجموع المخالفات: ${filteredRecords.length}`}</div>
        </div>

        <table style="width: 100%; border-collapse: collapse; text-align: ${isFr ? 'left' : 'right'}; font-size: 11.5px;">
          <thead>
            <tr style="background-color: #f1f5f9; border-top: 1.5px solid #0f172a; border-bottom: 1.5px solid #0f172a;">
              <th style="padding: 7px; text-align: center;">N°</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Date / Heure' : 'التاريخ / التوقيت'}</th>
              <th style="padding: 7px;">${isFr ? 'Élève' : 'اسم التلميذ'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Code Massar' : 'رقم مسار'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Classe' : 'القسم'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Matière' : 'المادة'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Type' : 'نوع الإجراء'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Catégorie' : 'التصنيف'}</th>
              <th style="padding: 7px;">${isFr ? 'Description' : 'الواقعة'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Tuteur' : 'ولي الأمر'}</th>
              <th style="padding: 7px; text-align: center;">${isFr ? 'Signalé par' : 'المبلغ'}</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || `<tr><td colspan="11" style="text-align: center; padding: 20px; color: #64748b;">${isFr ? 'Aucun enregistrement' : 'لا توجد مخالفات مسجلة'}</td></tr>`}
          </tbody>
        </table>
      </div>
    `;

    printDocument({
      title: isFr ? 'Registre_Discipline' : 'سجل_المواظبة_والسلوك',
      landscape: true,
    });
  };

  // Helper for rendering preview commitment content
  const previewStudent = commitmentToPreview
    ? students.find((s) => s.id === commitmentToPreview.studentId)
    : null;
  const previewSigner = commitmentToPreview?.commitmentSigner || 'ولي الأمر والتلميذ';
  const isStudentOnly = previewSigner === 'التلميذ فقط';
  const isLegalized = previewSigner === 'التزام مصادق عليه (المقاطعة)';

  let previewTitle = 'التـزام وتعهـد ولي الأمر والتلميذ بالانضبـاط وحسـن السيـرة';
  if (isStudentOnly) {
    previewTitle = 'التـزام وتعهـد التلميـذ بالانضبـاط وحسـن السيـرة داخل المؤسسة';
  } else if (isLegalized) {
    previewTitle = 'التـزام وتعهـد مصـادق عـلى صـحة توقيـعه (النظام الداخلي)';
  }

  return (
    <ModuleModal
      title={isFr ? 'Registre de discipline et assiduité' : 'سجل المواظبة والسلوك'}
      subtitle={
        isFr
          ? 'Enregistrement des infractions en classe, notifications WhatsApp et engagements signés'
          : 'توثيق وضبط مخالفات وسلوكيات التلاميذ داخل الفصول، الإجراءات التأديبية، واستدعاءات أولياء الأمور'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Month Navigation Bar */}
        <div className="no-print bg-slate-800 text-white p-2.5 rounded-lg flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              <span>{isFr ? 'Période / Mois :' : 'الفترة / الشهر:'}</span>
            </span>

            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
              title={isFr ? 'Mois précédent' : 'الشهر السابق'}
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1 text-xs sm:text-sm font-bold bg-slate-900 border border-slate-600 text-amber-300 rounded cursor-pointer"
            >
              <option value="الكل">{isFr ? 'Toute l’année scolaire' : 'جميع شهور السنة الدراسية'}</option>
              {ACADEMIC_MONTHS.map((m) => (
                <option key={m.key} value={m.key}>
                  {isFr ? m.labelFr : m.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1 rounded bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
              title={isFr ? 'Mois suivant' : 'الشهر الموالي'}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-300 font-medium">
              {isFr ? 'Enregistrements trouvés :' : 'المخالفات المسجلة:'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-black text-xs tabular-nums">
              {filteredRecords.length}
            </span>
          </div>
        </div>

        {/* KPI Dashboard Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-300 p-3 rounded shadow-xs">
            <div className="flex items-center justify-between text-slate-500 text-xs">
              <span>{isFr ? 'Total des signalements' : 'إجمالي المخالفات'}</span>
              <FileText className="w-4 h-4 text-slate-400" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">
              {stats.total}
            </div>
          </div>

          <div className="bg-white border border-amber-200 bg-amber-50/40 p-3 rounded shadow-xs">
            <div className="flex items-center justify-between text-amber-700 text-xs font-semibold">
              <span>{isFr ? 'Infractions ordinaires' : 'مخالفات عادية'}</span>
              <AlertCircle className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-amber-800 mt-1 tabular-nums">
              {stats.infractions}
            </div>
          </div>

          <div className="bg-white border border-emerald-200 bg-emerald-50/40 p-3 rounded shadow-xs">
            <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold">
              <span>{isFr ? 'Tuteurs informés' : 'تم إخبار ولي الأمر'}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-emerald-800 mt-1 tabular-nums">
              {stats.notified}
            </div>
          </div>

          <div className="bg-white border border-blue-200 bg-blue-50/40 p-3 rounded shadow-xs">
            <div className="flex items-center justify-between text-blue-700 text-xs font-semibold">
              <span>{isFr ? 'Engagements signés' : 'التزامات موقعة'}</span>
              <FileText className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-2xl font-black text-blue-900 mt-1 tabular-nums">
              {stats.commitments}
            </div>
          </div>
        </div>

        {/* Action & Filter Toolbar */}
        <div className="no-print bg-white border border-slate-300 p-3.5 rounded flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute top-2.5 start-2.5" />
              <input
                type="text"
                placeholder={isFr ? 'Recherche (Élève, Massar, Fait, Matière...)' : 'بحث بالاسم، رقم مسار، الواقعة، أو المادة...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ps-8 pe-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded w-48 sm:w-60"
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
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white font-semibold"
            >
              <option value="الكل">{isFr ? 'Tous les types' : 'جميع الإجراءات'}</option>
              {BEHAVIOR_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white font-semibold"
            >
              <option value="الكل">{isFr ? 'Toutes catégories' : 'جميع التصنيفات'}</option>
              {BEHAVIOR_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAddModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#a4463f] hover:bg-[#8d3b35] text-white rounded cursor-pointer transition shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isFr ? 'Nouveau signalement' : '+ تسجيل مخالفة / سلوك'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer transition"
              title={isFr ? 'Exporter en Excel' : 'تصدير إلى إكسيل'}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>

            {FEATURES.behaviorPrint && (
              <button
                type="button"
                onClick={handlePrintRegister}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-700 hover:bg-slate-800 text-white rounded cursor-pointer transition"
                title={isFr ? 'Imprimer le registre' : 'طباعة السجل'}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isFr ? 'Imprimer' : 'طباعة'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Behavior Records Table */}
        <div className="bg-white border border-slate-300 rounded overflow-hidden shadow-xs">
          <div className="overflow-x-auto max-h-[50vh]">
            <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
              <thead className="bg-slate-100 border-b border-slate-300 sticky top-0 text-slate-700 font-bold">
                <tr>
                  <th className="p-2.5">{isFr ? 'Date & Horaire' : 'التاريخ والتوقيت'}</th>
                  <th className="p-2.5">{isFr ? 'Élève' : 'التلميذ(ة)'}</th>
                  <th className="p-2.5">{isFr ? 'Classe' : 'القسم'}</th>
                  <th className="p-2.5">{isFr ? 'Matière' : 'المادة'}</th>
                  <th className="p-2.5">{isFr ? 'Type d’action' : 'نوع الإجراء'}</th>
                  <th className="p-2.5">{isFr ? 'Infraction' : 'التصنيف والمخالفة'}</th>
                  <th className="p-2.5">{isFr ? 'Détails du fait' : 'تفاصيل الواقعة'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'Tuteur informé ?' : 'إخبار ولي الأمر'}</th>
                  <th className="p-2.5">{isFr ? 'Signalé par' : 'المبلّغ'}</th>
                  <th className="p-2.5 text-center">{isFr ? 'Actions & Imprimer' : 'إجراءات وطباعة'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-12 text-slate-500">
                      <div className="space-y-1">
                        <p className="font-semibold text-slate-700 text-sm">
                          {isFr ? 'Aucune infraction trouvée.' : 'لا توجد مخالفات مسجلة في هذه الفترة أو المطابقة للبحث.'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {isFr ? 'Cliquez sur "+ Nouveau signalement" pour ajouter une infraction.' : 'انقر على زر «+ تسجيل مخالفة / سلوك» لإضافة واقعة جديدة وستظهر فوراً في هذا الجدول.'}
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((rec) => {
                    const studentObj = students.find((s) => s.id === rec.studentId);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50 transition">
                        {/* Date and Time */}
                        <td className="p-2.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-bold text-slate-700">{rec.date}</div>
                          {rec.time && (
                            <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{rec.time}</span>
                            </div>
                          )}
                        </td>

                        {/* Student Name & Massar */}
                        <td className="p-2.5">
                          <div className="font-bold text-slate-900">{rec.studentName}</div>
                          <div className="text-[11px] font-mono text-slate-500">{rec.massarCode}</div>
                        </td>

                        {/* Class */}
                        <td className="p-2.5 font-semibold text-slate-700">{rec.className}</td>

                        {/* Subject */}
                        <td className="p-2.5">
                          {rec.subject ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                              <BookOpen className="w-3 h-3 text-blue-600" />
                              {rec.subject}
                            </span>
                          ) : (
                            <span className="text-slate-400 italic">-</span>
                          )}
                        </td>

                        {/* Action Type & Commitment Details */}
                        <td className="p-2.5 whitespace-nowrap">
                          <div>{renderTypeBadge(rec.type)}</div>
                          {rec.type === 'التزام' && (
                            <div className="mt-1 space-y-0.5">
                              {rec.commitmentSigner && (
                                <div className="text-[10px] font-bold text-slate-600">
                                  [{rec.commitmentSigner}]
                                </div>
                              )}
                              <div>
                                {rec.commitmentStatus === 'تم التوقيع والإرجاع' ? (
                                  <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                                    <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                                    <span>تم التوقيع</span>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleCommitmentStatus(rec)}
                                    className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-900 bg-amber-50 border border-amber-300 px-1.5 py-0.2 rounded hover:bg-amber-100 cursor-pointer"
                                    title="انقر لتأكيد إرجاع وتوقيع الالتزام"
                                  >
                                    <Clock className="w-2.5 h-2.5 text-amber-700" />
                                    <span>في انتظار التوقيع</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </td>

                        {/* Category */}
                        <td className="p-2.5">
                          <span className="inline-block px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-800 border border-slate-300">
                            {rec.category}
                          </span>
                        </td>

                        {/* Description & Report Attachment */}
                        <td className="p-2.5 max-w-xs">
                          {rec.description && (
                            <div className="text-slate-800 line-clamp-2 text-xs mb-1" title={rec.description}>
                              {rec.description}
                            </div>
                          )}
                          {rec.reportAttachment ? (
                            <button
                              type="button"
                              onClick={() => setPreviewAttachmentUrl(rec.reportAttachment!)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 cursor-pointer transition shadow-2xs"
                              title="عرض تقرير المبلّغ الممسوح ضوئياً"
                            >
                              <Paperclip className="w-3 h-3 text-amber-700" />
                              <span>تقرير المبلّغ (مرفق)</span>
                              <Eye className="w-3 h-3 text-amber-600" />
                            </button>
                          ) : !rec.description ? (
                            <span className="text-slate-400 italic text-xs">-</span>
                          ) : null}
                        </td>

                        {/* Guardian Notification Status */}
                        <td className="p-2.5 text-center whitespace-nowrap">
                          {rec.guardianNotified ? (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300"
                              title={`تم إخبار ولي الأمر عبر: ${rec.notificationMethod || 'اتصال هاتفي'}`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{rec.notificationMethod || (isFr ? 'Notifié' : 'تم الإخبار')}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                onEditRecord({
                                  ...rec,
                                  guardianNotified: true,
                                  notificationMethod: 'اتصال هاتفي',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 cursor-pointer transition"
                              title={isFr ? 'Cliquer pour marquer le tuteur comme notifié' : 'انقر لتأكيد إخبار ولي الأمر هاتفياً'}
                            >
                              <PhoneCall className="w-3 h-3 text-amber-600" />
                              <span>{isFr ? 'Non notifié' : 'لم يتم الإخبار'}</span>
                            </button>
                          )}
                        </td>

                        {/* Reported By */}
                        <td className="p-2.5 whitespace-nowrap text-xs text-slate-600">
                          {rec.reportedBy || <span className="text-slate-400 italic">-</span>}
                        </td>

                        {/* Action Buttons */}
                        <td className="p-2.5 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {/* WhatsApp Direct Message Button */}
                            {FEATURES.whatsappAutomation && (
                              <button
                                type="button"
                                onClick={() => handleSendWhatsApp(rec)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer shadow-xs transition"
                                title={isFr ? 'Envoyer message WhatsApp au tuteur' : 'إرسال إشعار فوري لولي الأمر عبر الواتساب'}
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                <span>واتساب</span>
                              </button>
                            )}

                            {/* Commitment Print / Preview Button */}
                            {FEATURES.behaviorPrint && (
                              <button
                                type="button"
                                onClick={() => setCommitmentToPreview(rec)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded cursor-pointer shadow-xs transition ${
                                  rec.type === 'التزام'
                                    ? 'bg-blue-700 hover:bg-blue-800 text-white'
                                    : 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200'
                                }`}
                                title={isFr ? 'Prévisualiser et imprimer l’engagement' : 'معاينة وطباعة وثيقة الالتزام'}
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{isFr ? 'Engagement' : 'طباعة الالتزام'}</span>
                              </button>
                            )}

                            {/* Entry Permission Quick Link */}
                            {studentObj && onOpenEntryPermission && (
                              <button
                                type="button"
                                onClick={() => onOpenEntryPermission(studentObj)}
                                className="p-1.5 rounded bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200 cursor-pointer"
                                title={isFr ? 'Émettre billet d’entrée' : 'إصدار ورقة سماح بالدخول'}
                              >
                                <Clock className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Edit button */}
                            <button
                              type="button"
                              onClick={() => openEditModal(rec)}
                              className="p-1.5 rounded text-slate-600 hover:bg-slate-200 cursor-pointer"
                              title={isFr ? 'Modifier' : 'تعديل'}
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>

                            {/* Delete button */}
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  confirm(
                                    isFr
                                      ? 'Êtes-vous sûr de vouloir supprimer cet enregistrement ?'
                                      : 'هل أنت متأكد من حذف هذا السجل نهائياً؟'
                                  )
                                ) {
                                  onDeleteRecord(rec.id);
                                }
                              }}
                              className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer"
                              title={isFr ? 'Supprimer' : 'حذف'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Commitment Document Preview Modal */}
        {commitmentToPreview && (
          <div className="fixed inset-0 z-60 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-150">
            <div className="bg-slate-900 rounded-lg shadow-2xl border border-slate-700 w-full max-w-4xl max-h-[94vh] flex flex-col overflow-hidden">
              {/* Modal Top Toolbar */}
              <div className="px-4 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 shrink-0">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-amber-400" />
                  <div>
                    <h3 className="font-bold text-sm sm:text-base leading-tight">
                      معاينة وثيقة الالتزام المدرسي
                    </h3>
                    <p className="text-xs text-slate-400">
                      التلميذ(ة): {commitmentToPreview.studentName} ({commitmentToPreview.className})
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {FEATURES.behaviorPrint && (
                    <button
                      type="button"
                      onClick={handlePrintCommitmentDirect}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-black bg-blue-600 hover:bg-blue-700 text-white rounded cursor-pointer shadow-sm transition"
                    >
                      <Printer className="w-4 h-4" />
                      <span>طباعة الالتزام الآن</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleExportCommitmentPdf}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded cursor-pointer transition"
                  >
                    <Download className="w-4 h-4" />
                    <span>تحميل PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setCommitmentToPreview(null)}
                    className="p-1.5 rounded hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                    title="إغلاق"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Sheet Container with White A4 Paper Look */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center bg-slate-800/80">
                <div
                  ref={commitmentSheetRef}
                  className="bg-white text-slate-900 p-8 sm:p-12 shadow-xl border border-slate-300 w-full max-w-[210mm] min-h-[297mm] flex flex-col justify-between"
                  style={{ boxSizing: 'border-box', fontFamily: "'Segoe UI', Tahoma, Arial, sans-serif" }}
                >
                  {/* Top Administrative Header */}
                  <div>
                    <div style={{ borderBottom: '2.5px double #1e293b', paddingBottom: '10px', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        {/* Right Hierarchy */}
                        <div style={{ flex: 1, textAlign: 'right', fontSize: '11px', lineHeight: '1.4', fontWeight: 700, color: '#0f172a' }}>
                          <div style={{ fontSize: '13px', fontWeight: 900, color: '#0f172a' }}>المملكة المغربية</div>
                          <div style={{ fontSize: '10px', fontWeight: 800, color: '#1e293b' }}>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                          <div style={{ color: '#475569', fontSize: '10px', marginTop: '2px' }}>
                            الأكاديمية الجهوية: <span style={{ fontWeight: 800, color: '#0f172a' }}>{schoolInfo.academy || 'درعة - تافيلالت'}</span>
                          </div>
                          <div style={{ color: '#475569', fontSize: '10px' }}>
                            المديرية الإقليمية: <span style={{ fontWeight: 800, color: '#0f172a' }}>{schoolInfo.directorate || ''}</span>
                          </div>
                          <div style={{ color: '#a4463f', fontWeight: 900, fontSize: '12px', marginTop: '2px' }}>
                            {schoolInfo.institution || 'مؤسسة تعليمية'}
                          </div>
                        </div>

                        {/* Center Emblem & Title */}
                        <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                          <img
                            src={schoolInfo.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
                            alt="شعار المملكة"
                            style={{ height: '52px', width: 'auto', objectFit: 'contain', marginBottom: '4px' }}
                          />
                          <div style={{ background: '#f8fafc', border: '1.5px solid #0f172a', padding: '4px 16px', borderRadius: '6px' }}>
                            <h2 style={{ margin: 0, fontSize: '13px', fontWeight: 900, color: '#0f172a' }}>
                              وثيقة التزام وانضباط مدرسي
                            </h2>
                          </div>
                          <div style={{ fontSize: '10px', fontWeight: 700, color: '#a4463f', marginTop: '3px' }}>
                            الموسم الدراسي: {schoolInfo.academicYear || '2026/2027'}
                          </div>
                        </div>

                        {/* Left Info */}
                        <div style={{ flex: 1, textAlign: 'left', fontSize: '10px', lineHeight: '1.4', color: '#1e3a8a', fontWeight: 700 }}>
                          <div style={{ fontSize: '10px', fontWeight: 800 }}>ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ</div>
                          <div style={{ color: '#475569', marginTop: '8px', fontSize: '10px' }}>
                            تاريخ الإصدار: <span style={{ fontWeight: 800, color: '#0f172a', fontFamily: 'monospace' }}>{commitmentToPreview.date}</span>
                          </div>
                          <div style={{ color: '#64748b', fontSize: '10px', marginTop: '2px' }}>الإدارة التربوية / الحراسة العامة</div>
                        </div>
                      </div>
                    </div>

                    {/* Document Title Header */}
                    <div style={{ textAlign: 'center', margin: '20px 0 15px' }}>
                      <h2 style={{ fontSize: '18px', fontWeight: 900, textDecoration: 'underline', color: '#0f172a', marginBottom: '4px' }}>
                        {previewTitle}
                      </h2>
                    </div>

                    {/* Intro text */}
                    <p style={{ fontSize: '13.5px', textAlign: 'justify', lineHeight: 1.8, marginBottom: '14px', color: '#1e293b' }}>
                      {isStudentOnly ? (
                        <>
                          أنا الموقع أسفله، التلميذ(ة): <strong>{commitmentToPreview.studentName}</strong>، المسجل(ة) بالقسم: <strong>{commitmentToPreview.className}</strong> (رقم مسار: <code>{commitmentToPreview.massarCode}</code>)، أتعهد وألتزم بمقتضى هذه الوثيقة أمام إدارة المؤسسة وهيئة التدريس بما يلي:
                        </>
                      ) : (
                        <>
                          أنا الموقع أسفله، ولي أمر التلميذ(ة): <strong>{commitmentToPreview.studentName}</strong>، المسجل(ة) بالقسم: <strong>{commitmentToPreview.className}</strong> (رقم مسار: <code>{commitmentToPreview.massarCode}</code>)، أتعهد وألتزم بمقتضى هذه الوثيقة بما يلي:
                        </>
                      )}
                    </p>

                    {/* Formal Pledges / Rules List */}
                    <ul style={{ fontSize: '13px', lineHeight: 2, margin: '12px 24px', color: '#1e293b' }}>
                      <li>الحرص التام على المواظبة وتفادي كل تأخر أو غياب غير مبرر.</li>
                      <li>احترام القانون الداخلي للمؤسسة والهندام المدرسي وإحضار كافة المقررات والدفاتر بانتظام.</li>
                      <li>عدم عرقلة السير العادي للدروس والانتباه التام وكتابة الدرس في حينه أثناء الحصة.</li>
                      <li>إنجاز الواجبات والتمارين المنزلية في موعدها المحدد من طرف الأستاذ(ة).</li>
                      <li>منع استخدام الهاتف النقال أو أي جهاز إلكتروني غير تربوي داخل المؤسسة بشكل قاطع.</li>
                      <li>المحافظة على ممتلكات وتجهيزات المؤسسة وحسن السلوك مع كافة الأطر الإدارية والتربوية والزملاء.</li>
                    </ul>

                    {/* Infraction Box */}
                    <div style={{ backgroundColor: '#f8fafc', border: '1.5px solid #cbd5e1', borderRadius: '6px', padding: '10px 14px', margin: '16px 0' }}>
                      <div style={{ fontSize: '12px', color: '#475569', fontWeight: 'bold' }}>
                        موضوع هذا الالتزام والمخالفة المرصودة:
                      </div>
                      <div style={{ fontSize: '13.5px', fontWeight: 'bold', color: '#0f172a', marginTop: '3px' }}>
                        [{commitmentToPreview.category}] {commitmentToPreview.description} {commitmentToPreview.subject ? `(حصة: ${commitmentToPreview.subject})` : ''}
                      </div>
                    </div>

                    {/* Legal Warning Notice */}
                    <p style={{ fontSize: '12px', color: '#b91c1c', fontWeight: 'bold', lineHeight: 1.6, margin: '16px 0 25px' }}>
                      {isLegalized
                        ? 'تنبيه: يجب المصادقة على صحة توقيع هذا الالتزام لدى مصالح الجماعة / المقاطعة المختصة وإرجاع الأصل لإدارة المؤسسة داخل أجل 48 ساعة، وفي حالة تكرار أي إخلال بهذا التعهد تتم الإحالة المباشرة على مجلس الانضباط واتخاذ التدابير التأديبية المنصوص عليها.'
                        : 'وفي حالة تكرار أي مخالفة أو إخلال بهذا التعهد، فإن إدارة المؤسسة ستتخذ الإجراءات التأديبية اللازمة فوراً وفق القانون الداخلي للمؤسسة (بما في ذلك الإحالة على مجلس الانضباط).'}
                    </p>
                  </div>

                  {/* Bottom Signatures Box */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: '30px', paddingTop: '15px', borderTop: '1px dashed #cbd5e1' }}>
                    <div style={{ textAlign: 'center', width: '45%' }}>
                      <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '70px', color: '#0f172a' }}>
                        {isStudentOnly
                          ? 'توقيع التلميذ(ة)'
                          : isLegalized
                          ? 'توقيع ولي الأمر (مصحح الإمضاء بالمقاطعة)'
                          : 'توقيع التلميذ(ة) وولي الأمر'}
                      </div>
                      <div style={{ borderTop: '1px dashed #94a3b8', fontSize: '11px', color: '#64748b', paddingTop: '4px' }}>
                        {isLegalized ? '(تأشيرة وخاتم مصلحة تصحيح الإمضاء)' : 'التاريخ والتوقيع'}
                      </div>
                    </div>

                    <div style={{ textAlign: 'center', width: '45%' }}>
                      <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '70px', color: '#0f172a' }}>
                        عن إدارة المؤسسة / الحراسة العامة
                      </div>
                      <div style={{ borderTop: '1px dashed #94a3b8', fontSize: '11px', color: '#64748b', paddingTop: '4px' }}>
                        الخاتم والتوقيع
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Form Modal (Add / Edit) */}
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3">
            <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="bg-slate-800 text-white px-4 py-3 flex items-center justify-between">
                <h3 className="font-bold text-sm sm:text-base flex items-center gap-2">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>
                    {editingRecord
                      ? isFr
                        ? 'Modifier l’infraction disciplinaire'
                        : 'تعديل تسجيل المخالفة والسلوك'
                      : isFr
                      ? 'Nouveau signalement d’infraction'
                      : 'تسجيل مخالفة / سلوك مدرسي جديد'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSaveForm} className="p-4 space-y-3.5 max-h-[85vh] overflow-y-auto">
                {/* Student Selection */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isFr ? 'Élève concerné *' : 'التلميذ(ة) المعني(ة) *'}
                  </label>
                  <select
                    value={formStudentId}
                    onChange={(e) => setFormStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                    required
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.lastName} {s.firstName} ({s.className} - {s.massarCode})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Guardian Info & Notification Card */}
                <div className="bg-slate-50 border border-slate-300 rounded p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between text-xs font-semibold text-slate-700">
                    <div className="flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-slate-500" />
                      <span>{isFr ? 'Tuteur :' : 'ولي الأمر :'}</span>
                      <span className="font-bold text-slate-900">
                        {selectedFormStudent?.guardianName || (isFr ? 'Non renseigné' : 'غير مسجل')}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-slate-800 font-bold">
                      <Phone className="w-3.5 h-3.5 text-slate-500" />
                      <span>{selectedFormStudent?.guardianPhone || '-'}</span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formGuardianNotified}
                        onChange={(e) => setFormGuardianNotified(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-[#a4463f] focus:ring-0 cursor-pointer"
                      />
                      <span>{isFr ? 'Tuteur légal déjà informé ?' : 'هل تم إخبار ولي الأمر ؟'}</span>
                    </label>

                    {formGuardianNotified && (
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        <span className="text-slate-600">{isFr ? 'Par :' : 'طريقة الإخبار :'}</span>
                        <select
                          value={formNotificationMethod}
                          onChange={(e) => setFormNotificationMethod(e.target.value as any)}
                          className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-bold"
                        >
                          <option value="اتصال هاتفي">اتصال هاتفي</option>
                          <option value="رسالة WhatsApp">رسالة WhatsApp</option>
                          <option value="حضور مباشر">حضور مباشر بالمؤسسة</option>
                          <option value="إشعار كتابي / استدعاء">إشعار كتابي / استدعاء</option>
                        </select>
                      </div>
                    )}
                  </div>
                </div>

                {/* Date & Time */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isFr ? 'Date de l’incident *' : 'تاريخ الواقعة *'}
                    </label>
                    <input
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded font-mono"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isFr ? 'Horaire / Séance' : 'التوقيت / الحصة'}
                    </label>
                    <input
                      type="text"
                      value={formTime}
                      onChange={(e) => setFormTime(e.target.value)}
                      placeholder="مثال: 08:30 - 09:30"
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded font-mono"
                    />
                  </div>
                </div>

                {/* Subject & Reported By */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isFr ? 'Matière *' : 'المادة الدراسية *'}
                    </label>
                    <select
                      value={formSubject}
                      onChange={(e) => setFormSubject(e.target.value)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded bg-white font-semibold"
                    >
                      {SUBJECTS_LIST.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                    {formSubject === 'أخرى' && (
                      <input
                        type="text"
                        value={formCustomSubject}
                        onChange={(e) => setFormCustomSubject(e.target.value)}
                        placeholder="حدد المادة الدراسية هنا..."
                        className="w-full mt-1.5 px-3 py-1.5 text-sm border border-blue-400 bg-blue-50/40 rounded focus:ring-1 focus:ring-blue-500 animate-in fade-in duration-150"
                        autoFocus
                        required
                      />
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isFr ? 'Signalé par (Professeur / Surveillant)' : 'المبلّغ (الأستاذ / الحارس العام)'}
                    </label>
                    <input
                      type="text"
                      value={formReportedBy}
                      onChange={(e) => setFormReportedBy(e.target.value)}
                      placeholder={isFr ? 'Ex: M. Alaoui' : 'مثال: ذ. الفلاني / الحراسة العامة'}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                    />
                  </div>
                </div>

                {/* Type & Category */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isFr ? 'Type d’action / Mesure *' : 'نوع الإجراء *'}
                    </label>
                    <select
                      value={formType}
                      onChange={(e) => setFormType(e.target.value as BehaviorType)}
                      disabled={!FEATURES.behaviorActions}
                      className={`w-full px-3 py-2 text-sm border border-slate-300 rounded font-semibold ${
                        !FEATURES.behaviorActions ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-white'
                      }`}
                    >
                      {BEHAVIOR_TYPES.map((t) => (
                        <option key={t} value={t} disabled={!FEATURES.behaviorActions && t !== 'مخالفة'}>
                          {t} {!FEATURES.behaviorActions && t !== 'مخالفة' ? '🔒 (النسخة الشاملة)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isFr ? 'Catégorie d’infraction *' : 'تصنيف المخالفة *'}
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value as BehaviorCategory)}
                      className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded bg-white font-semibold"
                    >
                      {BEHAVIOR_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                    {formCategory === 'أخرى' && (
                      <input
                        type="text"
                        value={formCustomCategory}
                        onChange={(e) => setFormCustomCategory(e.target.value)}
                        placeholder="حدد تصنيف المخالفة بالتفصيل هنا..."
                        className="w-full mt-1.5 px-3 py-1.5 text-sm border border-blue-400 bg-blue-50/40 rounded focus:ring-1 focus:ring-blue-500 animate-in fade-in duration-150"
                        autoFocus
                        required
                      />
                    )}
                  </div>
                </div>

                {/* Conditional Commitment Details Section */}
                {formType === 'التزام' && (
                  <div className="bg-blue-50/70 border border-blue-300 rounded p-3 space-y-2.5 animate-in fade-in duration-150">
                    <div className="text-xs font-black text-blue-900 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-blue-700" />
                      <span>تفاصيل توقيع الالتزام:</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          الموقع على الالتزام *
                        </label>
                        <select
                          value={formCommitmentSigner}
                          onChange={(e) => setFormCommitmentSigner(e.target.value as any)}
                          className="w-full px-2.5 py-1.5 text-xs border border-blue-300 rounded bg-white font-semibold"
                        >
                          <option value="التلميذ فقط">التلميذ فقط (التزام داخلي)</option>
                          <option value="ولي الأمر والتلميذ">ولي الأمر والتلميذ معاً</option>
                          <option value="التزام مصادق عليه (المقاطعة)">التزام مصادق عليه بالمقاطعة</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">
                          حالة التوقيع *
                        </label>
                        <select
                          value={formCommitmentStatus}
                          onChange={(e) => setFormCommitmentStatus(e.target.value as any)}
                          className="w-full px-2.5 py-1.5 text-xs border border-blue-300 rounded bg-white font-semibold"
                        >
                          <option value="في انتظار التوقيع">في انتظار التوقيع</option>
                          <option value="تم التوقيع والإرجاع">تم التوقيع والإرجاع للأرشيف</option>
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                {/* Scanner & Report Attachment / Description */}
                <div className="space-y-3 bg-slate-50 border border-slate-300 rounded-lg p-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Camera className="w-4 h-4 text-[#a4463f]" />
                      <span>سكانر / إرفاق تقرير المبلّغ (الأستاذ / الإدارة) *</span>
                    </label>
                    <span className="text-[10px] text-slate-500 font-semibold">
                      مسح ضوئي بالكاميرا أو رفع صورة التقرير
                    </span>
                  </div>

                  {/* Hidden file & camera inputs */}
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setFormReportAttachment(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                  />

                  <input
                    type="file"
                    ref={cameraInputRef}
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        setFormReportAttachment(reader.result as string);
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                  />

                  {/* Action buttons to scan or upload report */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleStartPhoneScan}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs transition animate-pulse"
                    >
                      <Smartphone className="w-4 h-4 text-amber-300" />
                      <span>📱 تصوير الورقة بالهاتف (QR Scanner)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#a4463f] hover:bg-[#8d3b35] text-white rounded cursor-pointer shadow-xs transition"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>📸 كاميرا الحاسوب</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 rounded cursor-pointer transition"
                    >
                      <Upload className="w-3.5 h-3.5 text-slate-600" />
                      <span>📁 رفع ملف / صورة</span>
                    </button>

                    {formReportAttachment && (
                      <button
                        type="button"
                        onClick={() => setPreviewAttachmentUrl(formReportAttachment)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-800 border border-blue-300 hover:bg-blue-100 rounded cursor-pointer transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-blue-700" />
                        <span>معاينة التقرير الممسوح</span>
                      </button>
                    )}

                    {formReportAttachment && (
                      <button
                        type="button"
                        onClick={() => setFormReportAttachment('')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 rounded cursor-pointer transition"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>حذف المرفق</span>
                      </button>
                    )}
                  </div>

                  {/* Thumbnail Preview of Scanned Report */}
                  {formReportAttachment && (
                    <div className="relative inline-block border-2 border-emerald-400 rounded p-1 bg-white">
                      {formReportAttachment.startsWith('data:image/') ? (
                        <img
                          src={formReportAttachment}
                          alt="تقرير المبلّغ"
                          className="h-28 max-w-xs object-contain rounded cursor-pointer hover:opacity-90"
                          onClick={() => setPreviewAttachmentUrl(formReportAttachment)}
                        />
                      ) : (
                        <div
                          className="h-20 w-44 flex flex-col items-center justify-center bg-slate-100 rounded text-slate-700 cursor-pointer p-2 text-center"
                          onClick={() => setPreviewAttachmentUrl(formReportAttachment)}
                        >
                          <FileText className="w-6 h-6 text-red-600 mb-1" />
                          <span className="text-[11px] font-bold">مستند التقرير المرفق (PDF)</span>
                        </div>
                      )}
                      <div className="text-[10px] text-emerald-800 font-bold mt-1 text-center">
                        ✓ تم إرفاق تقرير المبلّغ بنجاح
                      </div>
                    </div>
                  )}

                  {/* Optional text description field */}
                  <div className="pt-2 border-t border-slate-200">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      {isFr ? 'Détails ou résumé textuel du rapport (optionnel)' : 'ملخص أو تفاصيل إضافية للواقعة (اختياري مع التقرير الممسوح):'}
                    </label>
                    <textarea
                      rows={2}
                      value={formDescription}
                      onChange={(e) => setFormDescription(e.target.value)}
                      placeholder={
                        isFr
                          ? 'Détails ou résumé du rapport...'
                          : 'يمكنك كتابة ملخص موجز أو ملاحظات حول التقرير هنا...'
                      }
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                    />
                  </div>
                </div>

                {/* Additional Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isFr ? 'Observations complémentaires' : 'ملاحظات إضافية'}
                  </label>
                  <input
                    type="text"
                    value={formNotes}
                    onChange={(e) => setFormNotes(e.target.value)}
                    placeholder="ملاحظات اختيارية..."
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                  >
                    {isFr ? 'Annuler' : 'إلغاء'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold bg-[#a4463f] hover:bg-[#8d3b35] text-white rounded cursor-pointer shadow-xs"
                  >
                    {editingRecord ? (isFr ? 'Mettre à jour' : 'حفظ التعديلات') : isFr ? 'Enregistrer' : 'تسجيل المخالفة'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal Preview for Scanned Reporter Report */}
        {previewAttachmentUrl && (
          <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
              <div className="flex items-center justify-between p-3.5 border-b bg-slate-100">
                <div className="flex items-center gap-2 font-black text-slate-800 text-sm">
                  <FileText className="w-4 h-4 text-[#a4463f]" />
                  <span>معاينة تقرير المبلّغ الممسوح ضوئياً</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewAttachmentUrl(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 hover:text-slate-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 overflow-auto flex-1 flex items-center justify-center bg-slate-900/5">
                {previewAttachmentUrl.startsWith('data:image/') ? (
                  <img
                    src={previewAttachmentUrl}
                    alt="معاينة التقرير"
                    className="max-h-[75vh] max-w-full object-contain rounded shadow"
                  />
                ) : (
                  <iframe
                    src={previewAttachmentUrl}
                    title="مستند التقرير"
                    className="w-full h-[75vh] border-0 rounded"
                  />
                )}
              </div>

              <div className="p-3 border-t bg-slate-50 flex justify-between items-center">
                <a
                  href={previewAttachmentUrl}
                  download="تقرير_المبلغ.png"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-700 hover:bg-slate-800 text-white rounded cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تحميل الوثيقة</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachmentUrl(null)}
                  className="px-4 py-1.5 text-xs font-bold bg-slate-200 hover:bg-slate-300 text-slate-800 rounded cursor-pointer"
                >
                  إغلاق
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal: QR Code to Scan Report with Mobile Phone */}
        {showPhoneScanModal && (
          <div className="fixed inset-0 z-70 flex items-center justify-center bg-black/75 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-slate-300 text-center">
              {/* Header */}
              <div className="p-4 bg-gradient-to-r from-blue-700 to-indigo-800 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-5 h-5 text-amber-300" />
                  <span className="font-black text-sm">📱 تصوير تقرير المبلّغ بالهاتف</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPhoneScanModal(false)}
                  className="p-1 rounded-lg text-white/80 hover:bg-white/20 transition cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                  امسح رمز QR بكاميرا الهاتف للالتقاط المباشر، وستظهر الورقة فوراً في هذه الاستمارة دون الحاجة لأي كابل أو نقل يدوي:
                </p>

                {/* QR Display */}
                <div className="flex flex-col items-center justify-center">
                  <div className="p-3 bg-white rounded-xl border-2 border-slate-200 shadow-md inline-block">
                    {phoneScanQrImage ? (
                      <img src={phoneScanQrImage} alt="QR Code" width={280} height={280} style={{ imageRendering: 'pixelated' }} />
                    ) : (
                      <div style={{ width: 280, height: 280, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                        جاري تحميل QR...
                      </div>
                    )}
                  </div>
                  <span className="text-[11px] font-mono font-bold text-blue-700 mt-2 dir-ltr select-all">
                    {phoneScanUrl}
                  </span>
                </div>

                {/* Pulse Status Waiting */}
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-center gap-2.5 text-blue-900 text-xs font-bold">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                  <span>في انتظار التقاط وتأكيد الصورة من الهاتف...</span>
                </div>

                <div className="text-[11px] text-slate-500 space-y-1 text-right bg-slate-50 p-3 rounded-lg border border-slate-200">
                  <div className="font-bold text-slate-700">تنبيهات مهمة لنجاح الاتصال:</div>
                  <div>• تأكد أن الهاتف والحاسوب متصلان بـ <strong>نفس شبكة Wi-Fi</strong>.</div>
                  <div>• افتح كاميرا هاتفك وامسح الرمز أعلاه، ثم التقط صورة للتقرير واضغط «إرسال للحاسوب».</div>
                  <div>• إذا تعذر فتح الرابط، تأكد من تشغيل ملف «تثبيت_الشهادة_المعتمدة.cmd» كمسؤول للسماح بالاتصال عبر جدار الحماية (Firewall).</div>
                </div>
              </div>

              {/* Footer */}
              <div className="p-3 bg-slate-100 border-t border-slate-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowPhoneScanModal(false)}
                  className="px-4 py-2 text-xs font-bold bg-slate-300 hover:bg-slate-400 text-slate-800 rounded-lg cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
