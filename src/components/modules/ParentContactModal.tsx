import React, { useState, useMemo, useRef } from 'react';
import {
  Phone,
  MessageSquare,
  Clock,
  User,
  CheckCircle2,
  AlertCircle,
  PhoneOff,
  PhoneMissed,
  HelpCircle,
  Copy,
  Check,
  Calendar,
  FileText,
  Search,
  History,
  X,
  PlusCircle,
  Save,
  Trash2,
  ListFilter,
  Users,
  Printer,
  ArrowRight,
  ShieldAlert,
  Send,
  CalendarDays,
  FileSpreadsheet,
  Zap,
  CheckSquare,
  Square,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  QrCode,
  Loader2,
  Wifi,
  WifiOff,
  Mic,
  Headphones,
  RefreshCw,
  ExternalLink,
  Pause,
  FolderOpen,
  Download,
} from 'lucide-react';
import type {
  ParentContactDecision,
  ParentContactMethod,
  ParentContactRecord,
  ParentContactResponseStatus,
  AbsenceParentReason,
  SchoolInfo,
  Student,
  MonthlyAbsenceStore,
  StudentBehaviorRecord,
  EntryPermission,
} from '../../types/school';
import { printDocument } from '../../utils/printUtils';

interface ParentContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
  initialStudentId?: string;
  initialClass?: string;
  initialDateStr?: string;
  initialPeriod?: 'AM' | 'PM' | 'FULL_DAY';
  schoolInfo: SchoolInfo;
  contactLogs: ParentContactRecord[];
  monthlyAbsenceStore?: MonthlyAbsenceStore;
  behaviorRecords?: StudentBehaviorRecord[];
  entryPermissions?: EntryPermission[];
  onSaveContactLog: (record: ParentContactRecord) => void;
  onDeleteContactLog?: (id: string) => void;
  onAutoJustifyAbsence?: (
    studentId: string,
    dateStr: string,
    period: 'AM' | 'PM' | 'FULL_DAY'
  ) => void;
  onUpdateStudentPhone?: (studentId: string, phone: string, guardianName?: string) => void;
  isFr?: boolean;
}

type NotificationCategory = 'absence' | 'tardiness' | 'behavior';

interface QueueItem {
  student: Student;
  reason: string;
  detail: string;
  selected: boolean;
  isSent: boolean;
  sentTime?: string;
  sentDate?: string;
  absenceDate?: string;
}

const ParentVoiceNotePlayer: React.FC<{
  log: ParentContactRecord;
  onUpdateLog: (updated: ParentContactRecord) => void;
  showNotification: (msg: string) => void;
}> = ({ log, onUpdateLog, showNotification }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const handleFetchAndPlay = async () => {
    if (log.responseAudioUrl) {
      if (audioRef.current) {
        if (isPlaying) {
          audioRef.current.pause();
          setIsPlaying(false);
        } else {
          audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
        }
      }
      return;
    }

    if (!window.mouainDesktop?.waFetchAudio) {
      showNotification('جلب الملف الصوتي متاح في النسخة المثبتة من التطبيق.');
      return;
    }

    setIsLoadingAudio(true);
    showNotification('جاري استخراج الملف الصوتي من الواتساب في الخلفية وحفظه...');
    try {
      const res = await window.mouainDesktop.waFetchAudio(log.guardianPhone, log.guardianName || log.studentName);
      if (res?.audioDataUrl) {
        const updated: ParentContactRecord = {
          ...log,
          responseStatus: 'whatsapp_audio',
          responseType: 'audio',
          responseAudioUrl: res.audioDataUrl,
          responseAudioPath: res.audioFilePath || '',
          responseAudioDuration: res.duration || '0:15',
          responseReceivedAt: new Date().toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' }),
        };
        onUpdateLog(updated);
        showNotification('✅ تم استخراج وحفظ الملف الصوتي بنجاح!');
        setTimeout(() => {
          if (audioRef.current) {
            audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
          }
        }, 250);
      } else {
        showNotification('لم يتم استخراج الأوديو تلقائياً، يمكنك فتحه والاستماع إليه مباشرة في الواتساب عبر زر السماعة 🎧');
      }
    } catch (err: any) {
      showNotification(`تعذر استخراج الملف الصوتي: ${err?.message || err}`);
    } finally {
      setIsLoadingAudio(false);
    }
  };

  const handleOpenWaChatDirectly = () => {
    if (!log.guardianPhone) {
      showNotification('رقم الهاتف غير متوفر');
      return;
    }
    if (window.mouainDesktop?.waOpenChat) {
      window.mouainDesktop.waOpenChat(log.guardianPhone);
      showNotification('جاري فتح محادثة الولي في نافذة الواتساب...');
    } else {
      window.open(`https://web.whatsapp.com/send?phone=${log.guardianPhone.replace(/\\D/g, '')}`, '_blank');
    }
  };

  const handleOpenFolder = async () => {
    if (window.mouainDesktop?.waOpenAudioFolder) {
      await window.mouainDesktop.waOpenAudioFolder(log.responseAudioPath);
      showNotification('تم فتح المجلد الذي يحتوي على الملفات الصوتية المسجلة.');
    }
  };

  const toggleRate = () => {
    const nextRate = playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    setPlaybackRate(nextRate);
    if (audioRef.current) audioRef.current.playbackRate = nextRate;
  };

  const formatSeconds = (sec: number) => {
    if (isNaN(sec) || sec <= 0) return '0:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="bg-gradient-to-r from-purple-50 via-indigo-50 to-purple-50 border-2 border-purple-300 rounded-xl p-2.5 shadow-sm space-y-2">
      {log.responseAudioUrl && (
        <audio
          ref={audioRef}
          src={log.responseAudioUrl}
          preload="auto"
          onTimeUpdate={() => {
            if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
          }}
          onLoadedMetadata={() => {
            if (audioRef.current) setDuration(audioRef.current.duration);
          }}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
          className="hidden"
        />
      )}

      {/* Header Info */}
      <div className="flex items-center justify-between text-xs font-black text-purple-950">
        <div className="flex items-center gap-1.5">
          <Mic className="w-4 h-4 text-purple-600 animate-pulse shrink-0" />
          <span>ملف صوتي (أوديو الولي)</span>
        </div>
        <div className="flex items-center gap-1">
          {log.responseAudioDuration && (
            <span className="text-[10px] font-mono font-bold bg-purple-200 text-purple-900 px-2 py-0.5 rounded-full">
              ⏱️ {log.responseAudioDuration}
            </span>
          )}
          {log.responseAudioPath && (
            <button
              type="button"
              onClick={handleOpenFolder}
              className="text-[10px] bg-white hover:bg-purple-100 text-purple-800 border border-purple-300 px-2 py-0.5 rounded-md font-bold flex items-center gap-1 shadow-2xs transition cursor-pointer"
              title="فتح الملف الصوتي المحفوظ على قرص الحاسوب"
            >
              <FolderOpen className="w-3 h-3 text-purple-700" />
              <span>الملف</span>
            </button>
          )}
        </div>
      </div>

      {/* Player Controls or Download Button */}
      {log.responseAudioUrl ? (
        <div className="bg-white p-2 rounded-lg border border-purple-200 shadow-2xs space-y-1.5">
          <div className="flex items-center gap-2">
            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={handleFetchAndPlay}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-md cursor-pointer transition ${
                isPlaying
                  ? 'bg-amber-500 hover:bg-amber-600 text-white animate-pulse'
                  : 'bg-purple-600 hover:bg-purple-700 text-white hover:scale-105'
              }`}
              title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل الأوديو'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ms-0.5" />}
            </button>

            {/* Progress Slider and Waveform */}
            <div className="flex-1 space-y-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={(e) => {
                  const val = parseFloat(e.target.value);
                  setCurrentTime(val);
                  if (audioRef.current) audioRef.current.currentTime = val;
                }}
                className="w-full accent-purple-600 h-1.5 bg-purple-100 rounded-lg cursor-pointer"
              />
              <div className="flex items-center justify-between text-[10px] font-mono text-purple-800 font-bold px-0.5">
                <span>{formatSeconds(currentTime)}</span>
                <span>{duration > 0 ? formatSeconds(duration) : (log.responseAudioDuration || '0:15')}</span>
              </div>
            </div>

            {/* Speed Toggle */}
            <button
              type="button"
              onClick={toggleRate}
              className="px-1.5 py-1 text-[10px] font-mono font-bold bg-purple-100 hover:bg-purple-200 text-purple-900 rounded-md border border-purple-300 transition cursor-pointer"
              title="تغيير سرعة الصوت"
            >
              {playbackRate}x
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 w-full">
          <button
            type="button"
            onClick={handleFetchAndPlay}
            disabled={isLoadingAudio}
            className="flex-1 py-2 px-3 bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-700 hover:from-purple-700 hover:to-indigo-800 text-white rounded-xl text-xs font-black shadow-md flex items-center justify-center gap-2 cursor-pointer transition hover:scale-102 active:scale-98 disabled:opacity-50"
          >
            {isLoadingAudio ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
                <span>جاري استخراج وحفظ الأوديو...</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current text-amber-300" />
                <span>🔊 تشغيل الأوديو مباشرة</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleOpenWaChatDirectly}
            className="px-2.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1 cursor-pointer transition hover:scale-105 shrink-0"
            title="فتح محادثة الولي في نافذة الواتساب للاستماع المباشر"
          >
            <span>🎧</span>
            <span>فتح في الواتساب</span>
          </button>
        </div>
      )}
    </div>
  );
};

export const ParentContactModal: React.FC<ParentContactModalProps> = ({
  isOpen,
  onClose,
  students,
  initialStudentId,
  initialClass,
  initialDateStr,
  initialPeriod = 'AM',
  schoolInfo,
  contactLogs,
  monthlyAbsenceStore,
  behaviorRecords = [],
  entryPermissions = [],
  onSaveContactLog,
  onDeleteContactLog,
  onAutoJustifyAbsence,
  onUpdateStudentPhone,
  isFr = false,
}) => {
  const [activeTab, setActiveTab] = useState<'full_register' | 'new_call' | 'batch_dispatch'>(
    initialStudentId ? 'new_call' : 'full_register'
  );

  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    initialStudentId || (students[0]?.id ?? '')
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>(initialClass || '');

  // Register filter state
  const [regSearch, setRegSearch] = useState('');
  const [regClass, setRegClass] = useState('');
  const [regMonth, setRegMonth] = useState<string>('all');
  const [regDate, setRegDate] = useState<string>('');
  const [regStatus, setRegStatus] = useState<string>('all');
  const [regDecision, setRegDecision] = useState<string>('all');
  const [isSyncingWa, setIsSyncingWa] = useState(false);

  // Dates and times for contact logging
  const todayIso = new Date().toISOString().slice(0, 10);
  const nowTime = new Date().toTimeString().slice(0, 5);

  // Absence date & time (the specific day and hour of absence)
  const [absenceDate, setAbsenceDate] = useState<string>(initialDateStr || todayIso);
  const [absenceTime, setAbsenceTime] = useState<string>('08:30 - 09:30');
  const [contactReason, setContactReason] = useState<string>(
    `تغيب عن حصة على الساعة 08:30 بتاريخ ${initialDateStr || todayIso}`
  );

  // Call execution date & time
  const [dateStr, setDateStr] = useState<string>(todayIso);
  const [timeStr, setTimeStr] = useState<string>(nowTime);
  const [period, setPeriod] = useState<'AM' | 'PM' | 'FULL_DAY'>(initialPeriod);
  const [contactMethod, setContactMethod] = useState<ParentContactMethod>('phone');
  const [responseStatus, setResponseStatus] =
    useState<ParentContactResponseStatus>('answered');
  const [reasonCategory, setReasonCategory] = useState<AbsenceParentReason>('sick');
  const [parentStatement, setParentStatement] = useState<string>('');
  const [decision, setDecision] = useState<ParentContactDecision>('justified');

  // Editing phone
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [tempPhone, setTempPhone] = useState('');
  const [tempGuardianName, setTempGuardianName] = useState('');
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [notification, setNotification] = useState<string | null>(null);

  // ========================================================
  // BATCH DISPATCH STATE (الميزة المجمعة الذكية)
  // ========================================================
  const [batchCategory, setBatchCategory] = useState<NotificationCategory>('absence');
  const [batchDate, setBatchDate] = useState<string>(todayIso);
  const [batchTime, setBatchTime] = useState<string>('08:30');
  const [batchDelayDuration, setBatchDelayDuration] = useState<string>('20 دقيقة');
  const [batchInfractionType, setBatchInfractionType] = useState<string>('عدم إحضار اللوازم المدرسية');
  const [batchClassFilter, setBatchClassFilter] = useState<string>('');
  const [batchSearchStudent, setBatchSearchStudent] = useState<string>('');
  const [batchScope, setBatchScope] = useState<'selected_date' | 'all_absents'>('all_absents');
  const [batchQueue, setBatchQueue] = useState<QueueItem[]>([]);

  // Sequential runner state
  const [isRunnerOpen, setIsRunnerOpen] = useState(false);
  const [runnerIndex, setRunnerIndex] = useState(0);

  // User/Supervisor permanent phone number (saved in localStorage)
  const [supervisorPhone, setSupervisorPhone] = useState<string>(() => {
    return localStorage.getItem('mouain_supervisor_phone') || '';
  });

  const handleUpdateSupervisorPhone = (val: string) => {
    setSupervisorPhone(val);
    localStorage.setItem('mouain_supervisor_phone', val);
  };

  // WhatsApp Background Session State
  const [waConnected, setWaConnected] = useState<boolean>(false);
  const [isWaLoading, setIsWaLoading] = useState<boolean>(false);
  const [isSendingBackground, setIsSendingBackground] = useState<boolean>(false);

  // Poll WhatsApp Web background connection status
  React.useEffect(() => {
    let isMounted = true;
    const checkWa = async () => {
      if (window.mouainDesktop?.waGetStatus) {
        try {
          const res = await window.mouainDesktop.waGetStatus();
          if (isMounted) {
            setWaConnected(Boolean(res?.connected));
          }
        } catch {
          // ignore
        }
      }
    };
    checkWa();
    const interval = setInterval(checkWa, 2500);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const handleConnectWhatsApp = async () => {
    if (!window.mouainDesktop?.waConnect) {
      showNotification('ميزة الواتساب التلقائي الصامت متوفرة فقط في تطبيق سطح المكتب المثبت.');
      return;
    }
    setIsWaLoading(true);
    try {
      showNotification('جاري فتح نافذة ربط الواتساب... المرجو مسح رمز QR من هاتفك لمرة واحدة فقط.');
      const res = await window.mouainDesktop.waConnect();
      if (res?.connected) {
        setWaConnected(true);
        showNotification('✅ تم ربط حساب الواتساب بنجاح! الإرسال الآن يتم في الخلفية بشكل صامت دون فتح أي نافذة.');
      }
    } catch (err: any) {
      showNotification(`خطأ في تشغيل الواتساب: ${err?.message || err}`);
    } finally {
      setIsWaLoading(false);
    }
  };

  const handleDisconnectWhatsApp = async () => {
    if (!window.mouainDesktop?.waDisconnect) return;
    try {
      await window.mouainDesktop.waDisconnect();
      setWaConnected(false);
      showNotification('تم تسجيل الخروج وقطع ارتباط الواتساب بنجاح.');
    } catch (err: any) {
      showNotification(`خطأ أثناء قطع الارتباط: ${err?.message || err}`);
    }
  };

  // Ensure institution name is properly taken from schoolInfo.institution
  const effectiveInstitutionName = useMemo(() => {
    const inst = (schoolInfo.institution || '').trim();
    if (!inst) {
      return isFr ? 'Établissement Scolaire' : 'المؤسسة التعليمية';
    }
    return inst;
  }, [schoolInfo.institution, isFr]);

  const printAreaRef = useRef<HTMLDivElement>(null);

  // Available classes
  const classesList = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort();
  }, [students]);

  // Filtered students for individual selection
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      if (selectedClass && s.className !== selectedClass) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase().trim();
      const fullName = `${s.lastName} ${s.firstName}`.toLowerCase();
      const massar = (s.massarCode || '').toLowerCase();
      return fullName.includes(q) || massar.includes(q);
    });
  }, [students, selectedClass, searchQuery]);

  // Active selected student for individual tab
  const activeStudent = useMemo(() => {
    return students.find((s) => s.id === selectedStudentId) || filteredStudents[0] || null;
  }, [students, selectedStudentId, filteredStudents]);

  // Sync temp guardian info when active student changes
  React.useEffect(() => {
    if (activeStudent) {
      setTempPhone(activeStudent.guardianPhone || '');
      setTempGuardianName(activeStudent.guardianName || '');
    }
  }, [activeStudent]);

  // Auto-update default contact reason when absence date or time changes
  const handleSetQuickAbsence = (timeLabel: string, reasonText: string) => {
    setAbsenceTime(timeLabel);
    setContactReason(`${reasonText} بتاريخ ${absenceDate} على الساعة ${timeLabel}`);
  };

  // Available months list extracted from logs, absence store, and current date
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    contactLogs.forEach((l) => {
      const d = l.absenceDate || l.dateStr || '';
      if (d.length >= 7) set.add(d.slice(0, 7));
    });
    if (monthlyAbsenceStore) {
      Object.keys(monthlyAbsenceStore).forEach((m) => set.add(m));
    }
    const currentMonth = todayIso.slice(0, 7);
    set.add(currentMonth);
    return Array.from(set).sort().reverse();
  }, [contactLogs, monthlyAbsenceStore, todayIso]);

  // Check if a record has exceeded 48 hours without justification or response
  const isOverdue48h = (log: ParentContactRecord): boolean => {
    if (log.responseStatus === 'no_response_48h') return true;
    if (log.contactMethod !== 'whatsapp') return false;
    if (log.responseStatus === 'whatsapp_replied' || log.responseStatus === 'whatsapp_audio') return false;
    if (log.decision !== 'notified') return false;
    const timeValue = log.createdAt
      ? new Date(log.createdAt).getTime()
      : new Date(`${log.dateStr}T${log.timeStr || '08:00'}`).getTime();
    if (isNaN(timeValue)) return false;
    const hoursElapsed = (Date.now() - timeValue) / (1000 * 60 * 60);
    return hoursElapsed >= 48;
  };

  // Filtered register logs for the full register tab
  const filteredAllLogs = useMemo(() => {
    return contactLogs.filter((log) => {
      if (regClass && log.className !== regClass) return false;

      // Month filter
      if (regMonth !== 'all') {
        const targetDate = log.absenceDate || log.dateStr || '';
        if (!targetDate.startsWith(regMonth)) return false;
      }

      // Specific date filter
      if (regDate) {
        const targetDate = log.absenceDate || log.dateStr || '';
        if (targetDate !== regDate) return false;
      }

      // Status filter
      if (regStatus !== 'all') {
        if (regStatus === 'no_response_48h') {
          if (!isOverdue48h(log)) return false;
        } else if (log.responseStatus !== regStatus) {
          return false;
        }
      }

      // Decision filter
      if (regDecision !== 'all' && log.decision !== regDecision) return false;

      // Search query
      if (!regSearch) return true;
      const q = regSearch.toLowerCase().trim();
      const sName = (log.studentName || '').toLowerCase();
      const mCode = (log.massarCode || '').toLowerCase();
      const gName = (log.guardianName || '').toLowerCase();
      const gPhone = (log.guardianPhone || '').toLowerCase();
      const stmt = (log.parentStatement || '').toLowerCase();
      const rsn = (log.contactReason || '').toLowerCase();
      const resp = (log.responseContent || '').toLowerCase();
      return (
        sName.includes(q) ||
        mCode.includes(q) ||
        gName.includes(q) ||
        gPhone.includes(q) ||
        stmt.includes(q) ||
        rsn.includes(q) ||
        resp.includes(q)
      );
    });
  }, [contactLogs, regClass, regMonth, regDate, regStatus, regDecision, regSearch]);

  // Statistics
  const stats = useMemo(() => {
    const total = contactLogs.length;
    const whatsappSent = contactLogs.filter((l) => l.responseStatus === 'whatsapp_sent' && !isOverdue48h(l)).length;
    const answered = contactLogs.filter((l) => l.responseStatus === 'answered').length;
    const noAnswer = contactLogs.filter(
      (l) => l.responseStatus === 'no_answer' || l.responseStatus === 'closed'
    ).length;
    const whatsappReplied = contactLogs.filter(
      (l) => l.responseStatus === 'whatsapp_replied' || l.responseStatus === 'whatsapp_audio'
    ).length;
    const overdue48h = contactLogs.filter((l) => isOverdue48h(l)).length;
    const justified = contactLogs.filter((l) => l.decision === 'justified').length;
    const summons = contactLogs.filter((l) => l.decision === 'summons_requested').length;
    return { total, whatsappSent, answered, noAnswer, whatsappReplied, overdue48h, justified, summons };
  }, [contactLogs]);

  // Sync WhatsApp Replies (Audio and Text messages)
  const handleSyncWhatsAppReplies = async () => {
    if (!window.mouainDesktop?.waSyncReplies) {
      showNotification('محرك مزامنة الواتساب غير متاح على هذه المنصة.');
      return;
    }
    setIsSyncingWa(true);
    try {
      const res = await window.mouainDesktop.waSyncReplies();
      if (!res.success) {
        showNotification(res.error || 'تعذر جلب المحادثات من الواتساب. تأكد من ربط حساب الواتساب.');
        setIsSyncingWa(false);
        return;
      }

      const replies: Array<{ title: string; isAudio: boolean; snippet: string; hasUnread?: boolean }> =
        res.replies || [];
      if (replies.length === 0) {
        showNotification('لم يتم العثور على رسائل واردة جديدة في الواتساب حالياً.');
        setIsSyncingWa(false);
        return;
      }

      let matchedCount = 0;
      replies.forEach((rep) => {
        const cleanTitle = rep.title.replace(/\D/g, '');
        const titleLast9 = cleanTitle.length >= 9 ? cleanTitle.slice(-9) : cleanTitle;

        // 1. Try to find existing log in contactLogs
        let matchedInLogs = false;
        contactLogs.forEach((log) => {
          const logDigits = (log.guardianPhone || '').replace(/\D/g, '');
          const logLast9 = logDigits.length >= 9 ? logDigits.slice(-9) : logDigits;
          const isPhoneMatch =
            (titleLast9 && logLast9 && titleLast9 === logLast9) ||
            (cleanTitle && logDigits && (cleanTitle.endsWith(logDigits) || logDigits.endsWith(cleanTitle)));
          const isNameMatch =
            (log.guardianName && rep.title.includes(log.guardianName)) ||
            (log.studentName && rep.title.includes(log.studentName));

          if (isPhoneMatch || isNameMatch) {
            matchedInLogs = true;
            const updated: ParentContactRecord = {
              ...log,
              responseStatus: rep.isAudio ? 'whatsapp_audio' : 'whatsapp_replied',
              responseType: rep.isAudio ? 'audio' : 'text',
              responseContent: rep.snippet || (rep.isAudio ? 'رسالة صوتية (أوديو)' : 'رد عبر الواتساب'),
              parentStatement: rep.isAudio
                ? (log.parentStatement ? `${log.parentStatement} | أرسل أوديو في الواتساب` : 'أرسل الولي رسالة صوتية (أوديو)')
                : (rep.snippet || log.parentStatement || 'رد عبر الواتساب'),
              responseReceivedAt: new Date().toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' }),
            };
            onSaveContactLog(updated);
            matchedCount++;

            // Auto-fetch audio in background if this reply is an audio note
            if (rep.isAudio && (log.guardianPhone || cleanTitle)) {
              const targetPhone = log.guardianPhone || cleanTitle;
              window.mouainDesktop?.waFetchAudio?.(targetPhone, log.guardianName || log.studentName).then((audioRes: any) => {
                if (audioRes?.audioDataUrl) {
                  onSaveContactLog({
                    ...updated,
                    responseAudioUrl: audioRes.audioDataUrl,
                    responseAudioPath: audioRes.audioFilePath || '',
                    responseAudioDuration: audioRes.duration || '0:15',
                  });
                }
              }).catch(() => {});
            }
          }
        });

        // 2. If not found in existing contactLogs, find student in students list and auto-create the log!
        if (!matchedInLogs) {
          const matchedStudent = students.find((s) => {
            const sDigits = (s.guardianPhone || '').replace(/\D/g, '');
            const sLast9 = sDigits.length >= 9 ? sDigits.slice(-9) : sDigits;
            const isPhoneMatch =
              (titleLast9 && sLast9 && titleLast9 === sLast9) ||
              (cleanTitle && sDigits && (cleanTitle.endsWith(sDigits) || sDigits.endsWith(cleanTitle)));
            const isNameMatch =
              (s.guardianName && rep.title.includes(s.guardianName)) ||
              (s.lastName && rep.title.includes(s.lastName));
            return isPhoneMatch || isNameMatch;
          });

          if (matchedStudent) {
            const autoRecord: ParentContactRecord = {
              id: `pcontact-auto-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              studentId: matchedStudent.id,
              studentName: `${matchedStudent.lastName} ${matchedStudent.firstName}`.trim(),
              massarCode: matchedStudent.massarCode || '',
              className: matchedStudent.className || '',
              guardianName: matchedStudent.guardianName || rep.title || 'ولي الأمر',
              guardianPhone: matchedStudent.guardianPhone || cleanTitle,
              dateStr: todayIso,
              timeStr: nowTime,
              period: 'AM',
              contactReason: 'مراسلة عبر الواتساب (رد وتجاوب الولي)',
              contactMethod: 'whatsapp',
              responseStatus: rep.isAudio ? 'whatsapp_audio' : 'whatsapp_replied',
              responseType: rep.isAudio ? 'audio' : 'text',
              responseContent: rep.snippet || (rep.isAudio ? 'رسالة صوتية (أوديو)' : 'رد عبر الواتساب'),
              parentStatement: rep.isAudio ? 'أرسل الولي رسالة صوتية (أوديو)' : (rep.snippet || 'رد ولي الأمر عبر الواتساب'),
              decision: 'notified',
              createdAt: new Date().toISOString(),
            };
            onSaveContactLog(autoRecord);
            matchedCount++;

            // Auto-fetch audio in background if this new reply is an audio note
            if (rep.isAudio && autoRecord.guardianPhone) {
              window.mouainDesktop?.waFetchAudio?.(autoRecord.guardianPhone, autoRecord.guardianName || autoRecord.studentName).then((audioRes: any) => {
                if (audioRes?.audioDataUrl) {
                  onSaveContactLog({
                    ...autoRecord,
                    responseAudioUrl: audioRes.audioDataUrl,
                    responseAudioPath: audioRes.audioFilePath || '',
                    responseAudioDuration: audioRes.duration || '0:15',
                  });
                }
              }).catch(() => {});
            }
          }
        }
      });

      if (matchedCount > 0) {
        showNotification(`تم العثور على ${matchedCount} رد/أوديو من أولياء الأمور وتحديث السجل تلقائياً! 🎯`);
      } else {
        showNotification(`تم فحص محادثات الواتساب (${replies.length} محادثة)، ولم تطابق أرقام مسجلة حالياً بالسجل.`);
      }
    } catch (err: any) {
      showNotification(`خطأ أثناء المزامنة: ${err?.message || err}`);
    } finally {
      setIsSyncingWa(false);
    }
  };

  // Auto-sync incoming WhatsApp replies when entering full_register tab
  const autoSyncedRef = useRef(false);
  React.useEffect(() => {
    if (activeTab === 'full_register' && waConnected && !autoSyncedRef.current) {
      autoSyncedRef.current = true;
      handleSyncWhatsAppReplies();
    }
  }, [activeTab, waConnected]);

  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);

  // Directly fetch audio message from WhatsApp for a specific parent record
  const handleFetchAudioForRecord = async (log: ParentContactRecord) => {
    if (!log.guardianPhone) {
      showNotification('رقم هاتف ولي الأمر غير متوفر.');
      return;
    }
    setLoadingAudioId(log.id);
    showNotification('جاري فحص محادثة الواتساب واستخراج الملف الصوتي للأب...');
    try {
      if (window.mouainDesktop?.waFetchAudio) {
        const res = await window.mouainDesktop.waFetchAudio(log.guardianPhone, log.guardianName || log.studentName);
        const updated: ParentContactRecord = {
          ...log,
          responseStatus: 'whatsapp_audio',
          responseType: 'audio',
          responseAudioUrl: res?.audioDataUrl || log.responseAudioUrl || '',
          responseAudioPath: res?.audioFilePath || log.responseAudioPath || '',
          responseAudioDuration: res?.duration || log.responseAudioDuration || '0:15',
          responseContent: 'رسالة صوتية (أوديو من الولي)',
          parentStatement: log.parentStatement ? `${log.parentStatement} | أوديو مستلم` : 'أرسل الولي رسالة صوتية (أوديو)',
          responseReceivedAt: new Date().toLocaleTimeString('ar-MA', { hour: '2-digit', minute: '2-digit' }),
        };
        onSaveContactLog(updated);
        showNotification('✅ تم استخراج الملف الصوتي بنجاح وجاهز للتشغيل الآن!');
      } else {
        const updated: ParentContactRecord = {
          ...log,
          responseStatus: 'whatsapp_audio',
          responseType: 'audio',
          responseContent: 'رسالة صوتية (أوديو من الولي)',
        };
        onSaveContactLog(updated);
        handleOpenWhatsAppChat(log.guardianPhone);
      }
    } catch (err: any) {
      showNotification(`خطأ أثناء استخراج الأوديو: ${err?.message || err}`);
    } finally {
      setLoadingAudioId(null);
    }
  };

  // Open parent's chat directly in WhatsApp Web window to listen to audio or chat
  const handleOpenWhatsAppChat = (phone: string) => {
    if (!phone) {
      showNotification('رقم هاتف ولي الأمر غير متوفر.');
      return;
    }
    if (window.mouainDesktop?.waOpenChat) {
      window.mouainDesktop.waOpenChat(phone);
      showNotification('جاري فتح محادثة الولي في نافذة الواتساب للاستماع والتواصل...');
    } else {
      const digits = formatMoroccanPhoneForWhatsApp(phone);
      window.open(`https://web.whatsapp.com/send?phone=${digits}`, '_blank');
    }
  };

  // 1-Click Excuse Quick Classification
  const handleQuickClassify = (
    log: ParentContactRecord,
    category: 'sick' | 'family' | 'promised_cert' | 'unjustified' | 'summons'
  ) => {
    let dec: ParentContactDecision = 'justified';
    let rCat: AbsenceParentReason | undefined = undefined;
    let statement = log.parentStatement || '';

    if (category === 'sick') {
      dec = 'justified';
      rCat = 'sick';
      statement = statement ? `${statement} (وعكة صحية / مبرر)` : 'وعكة صحية / مرض (مبرر ومقبول)';
      if (onAutoJustifyAbsence && log.studentId) {
        const targetDate = log.absenceDate || log.dateStr;
        onAutoJustifyAbsence(log.studentId, targetDate, log.period || 'FULL_DAY');
      }
    } else if (category === 'family') {
      dec = 'justified';
      rCat = 'family';
      statement = statement ? `${statement} (ظرف عائلي / مبرر)` : 'ظرف عائلي طارئ (مبرر ومقبول)';
      if (onAutoJustifyAbsence && log.studentId) {
        const targetDate = log.absenceDate || log.dateStr;
        onAutoJustifyAbsence(log.studentId, targetDate, log.period || 'FULL_DAY');
      }
    } else if (category === 'promised_cert') {
      dec = 'medical_cert_promised';
      statement = statement ? `${statement} (في انتظار إحضار الشهادة الطبية)` : 'وعد بإحضار شهادة طبية للإدارة';
    } else if (category === 'unjustified') {
      dec = 'unjustified';
      statement = statement ? `${statement} (غير مبرر / عدم التجاوب)` : 'غياب غير مبرر قانونياً';
    } else if (category === 'summons') {
      dec = 'summons_requested';
      statement = statement ? `${statement} (مطلوب استدعاء فوري)` : 'مطلوب استدعاء ولي الأمر للحضور للإدارة';
    }

    const updated: ParentContactRecord = {
      ...log,
      decision: dec,
      reasonCategory: rCat,
      parentStatement: statement,
    };
    onSaveContactLog(updated);
    showNotification(`تم حفظ القرار (${getDecisionBadgeText(dec)}) في السجل.`);
  };

  const getDecisionBadgeText = (d: ParentContactDecision) => {
    switch (d) {
      case 'justified':
        return 'مبرر ومقبول';
      case 'unjustified':
        return 'غير مبرر';
      case 'medical_cert_promised':
        return 'في انتظار الشهادة الطبية';
      case 'summons_requested':
        return 'مطلوب استدعاء';
      case 'notified':
        return 'تم إشعار الولي';
      default:
        return 'محدد';
    }
  };

  const showNotification = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleCopyPhone = () => {
    if (!activeStudent?.guardianPhone) return;
    navigator.clipboard.writeText(activeStudent.guardianPhone);
    setCopiedPhone(true);
    setTimeout(() => setCopiedPhone(false), 2000);
    showNotification(isFr ? 'Numéro de téléphone copié.' : 'تم نسخ رقم الهاتف بنجاح.');
  };

  const formatMoroccanPhoneForWhatsApp = (raw: string): string => {
    const digits = raw.replace(/\D/g, '');
    if (digits.startsWith('0') && digits.length === 10) {
      return `212${digits.slice(1)}`;
    }
    if (digits.startsWith('212')) return digits;
    return digits;
  };

  // Build message generator for batch dispatch
  const generateBatchMessage = (item: QueueItem): string => {
    const inst = effectiveInstitutionName;
    const sName = `${item.student.lastName} ${item.student.firstName}`.trim();
    const cName = item.student.className || '';
    const phoneFooter = supervisorPhone.trim()
      ? `\nللتواصل المباشر مع الحراسة العامة يرجى الاتصال على الرقم: ${supervisorPhone.trim()}`
      : '';
    const targetDate = item.absenceDate || batchDate;

    if (batchCategory === 'absence') {
      return `السلام عليكم ورحمة الله،\nتحية طيبة من إدارة ${inst}.\nنخبركم بتسجيل غياب ابنكم(تكم) ${sName} (القسم: ${cName}) يوم ${targetDate} (${item.detail || `على الساعة ${batchTime}`}).\nيرجى التواصل مع الحراسة العامة لتوضيح سبب الغياب وتسوية وضعيته.${phoneFooter}\nوشكراً لتعاونكم.`;
    }
    if (batchCategory === 'tardiness') {
      return `السلام عليكم ورحمة الله،\nتحية طيبة من إدارة ${inst}.\nنخبركم بتسجيل تأخر ابنكم(تكم) ${sName} (القسم: ${cName}) عن موعد الدخول يوم ${targetDate} على الساعة ${batchTime} (مدة التأخر: ${batchDelayDuration}).\nيرجى حثه على الانضباط في المواعيد لتفادي أي إجراء إداري.${phoneFooter}\nوشكراً لتعاونكم.`;
    }
    // behavior
    return `السلام عليكم ورحمة الله،\nتحية طيبة من إدارة ${inst}.\nنخبركم بتسجيل ملاحظة انضباطية في حق ابنكم(تكم) ${sName} (القسم: ${cName}) بتاريخ ${targetDate}:\n«${item.detail || batchInfractionType}».\nيرجى الحضور إلى الإدارة لمناقشة وضعيته التربوية.${phoneFooter}\nوشكراً لتعاونكم.`;
  };

  // ========================================================
  // NOTIFICATION STATUS & FETCH ENGINE
  // ========================================================
  const findSentLog = (studentId: string, targetDate: string, category: NotificationCategory) => {
    return contactLogs.find((l) => {
      if (l.studentId !== studentId) return false;
      const matchDate = l.absenceDate === targetDate || l.dateStr === targetDate;
      if (!matchDate) return false;
      const isWa = l.contactMethod === 'whatsapp' || l.responseStatus === 'whatsapp_sent';
      if (!isWa) return false;
      if (category === 'absence') {
        return (l.contactReason || '').includes('تغيب') || (l.parentStatement || '').includes('غياب') || Boolean(l.absenceDate);
      }
      if (category === 'tardiness') {
        return (l.contactReason || '').includes('تأخر') || (l.parentStatement || '').includes('تأخر');
      }
      if (category === 'behavior') {
        return (l.contactReason || '').includes('مخالفة') || (l.contactReason || '').includes('سلوك');
      }
      return true;
    });
  };

  const handleFetchTodayAbsents = (silent = false, forceAll = false) => {
    const absentsList: QueueItem[] = [];
    const seenEventKeys = new Set<string>();

    const targetScope = forceAll ? 'all_absents' : batchScope;

    // 1. Traverse monthlyAbsenceStore (all months or selected date's month)
    if (monthlyAbsenceStore) {
      const monthKeys = Object.keys(monthlyAbsenceStore).sort().reverse();

      monthKeys.forEach((mKey) => {
        if (targetScope === 'selected_date' && mKey !== batchDate.slice(0, 7)) {
          return;
        }

        const mData = monthlyAbsenceStore[mKey];
        if (!mData?.entries) return;

        students.forEach((s) => {
          if (batchClassFilter && s.className !== batchClassFilter) return;
          const entry = mData.entries[s.id];
          if (!entry) return;

          // A. Process dailyMarks if present
          if (entry.dailyMarks && Object.keys(entry.dailyMarks).length > 0) {
            const marksByDay: Record<string, { am?: string | boolean; pm?: string | boolean }> = {};

            Object.entries(entry.dailyMarks).forEach(([slotKey, markVal]) => {
              if (markVal === 'u' || markVal === 'j' || markVal === true) {
                const parts = slotKey.split('-');
                if (parts.length >= 2) {
                  const dayPadded = parts[0].padStart(2, '0');
                  const period = parts[1].toUpperCase();
                  if (!marksByDay[dayPadded]) marksByDay[dayPadded] = {};
                  if (period === 'AM') marksByDay[dayPadded].am = markVal;
                  else if (period === 'PM') marksByDay[dayPadded].pm = markVal;
                }
              }
            });

            Object.entries(marksByDay).forEach(([dayPadded, pMarks]) => {
              const actualDate = `${mKey}-${dayPadded}`;

              if (targetScope === 'selected_date' && actualDate !== batchDate) {
                return;
              }

              const eventKey = `${s.id}_${actualDate}`;
              if (seenEventKeys.has(eventKey)) return;

              const isAm = pMarks.am === 'u' || pMarks.am === 'j' || pMarks.am === true;
              const isPm = pMarks.pm === 'u' || pMarks.pm === 'j' || pMarks.pm === true;

              let periodDesc = 'اليوم بأكمله';
              if (isAm && !isPm) periodDesc = 'الفترة الصباحية (08:30 - 12:30)';
              else if (!isAm && isPm) periodDesc = 'الفترة المسائية (14:30 - 18:30)';

              const sentLog = findSentLog(s.id, actualDate, 'absence');
              const isSent = Boolean(sentLog);

              absentsList.push({
                student: s,
                reason: `تغيب يوم ${actualDate} (${periodDesc})`,
                detail: periodDesc,
                selected: !isSent,
                isSent,
                sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
                sentDate: sentLog?.dateStr || sentLog?.absenceDate,
                absenceDate: actualDate,
              });
              seenEventKeys.add(eventKey);
            });
          }

          // B. If student has absence count but no dailyMarks slots
          const totalAbsenceHalves = (entry.unjustifiedHalves || 0) + (entry.justifiedHalves || 0);
          const studentHasDailyMarks =
            entry.dailyMarks && Object.values(entry.dailyMarks).some((m) => m === 'u' || m === 'j' || m === true);

          if (!studentHasDailyMarks && totalAbsenceHalves > 0) {
            const summaryKey = `${s.id}_summary_${mKey}`;
            if (!seenEventKeys.has(summaryKey)) {
              if (targetScope !== 'selected_date' || batchDate.slice(0, 7) === mKey) {
                const sentLog = findSentLog(s.id, batchDate, 'absence');
                const isSent = Boolean(sentLog);

                absentsList.push({
                  student: s,
                  reason: `مجموع غياب شهر ${mKey}: (${entry.unjustifiedHalves || 0} غير مبرر / ${entry.justifiedHalves || 0} مبرر)`,
                  detail: `مسجل في سجل الغياب لشهر ${mKey}`,
                  selected: !isSent,
                  isSent,
                  sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
                  sentDate: sentLog?.dateStr || sentLog?.absenceDate,
                  absenceDate: `${mKey}-01`,
                });
                seenEventKeys.add(summaryKey);
              }
            }
          }
        });
      });
    }

    // 2. Also check entryPermissions for any recorded absence
    entryPermissions.forEach((p) => {
      if (batchClassFilter && p.className !== batchClassFilter) return;
      const actualDate = p.date || batchDate;
      if (targetScope === 'selected_date' && actualDate !== batchDate) return;

      const eventKey = `${p.studentId}_${actualDate}`;
      if (!seenEventKeys.has(eventKey)) {
        const r = p.reason || '';
        if (r.includes('غياب') || !r.includes('تأخر')) {
          const st = students.find((s) => s.id === p.studentId);
          if (st) {
            const sentLog = findSentLog(st.id, actualDate, 'absence');
            const isSent = Boolean(sentLog);

            absentsList.push({
              student: st,
              reason: `إذن دخول بعد غياب (${actualDate})`,
              detail: p.reason || `حصة على الساعة ${p.time || '08:30'}`,
              selected: !isSent,
              isSent,
              sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
              sentDate: sentLog?.dateStr || actualDate,
              absenceDate: actualDate,
            });
            seenEventKeys.add(eventKey);
          }
        }
      }
    });

    // 3. Sort: Unsent first, then newest date first
    absentsList.sort((a, b) => {
      if (a.isSent !== b.isSent) {
        return a.isSent ? 1 : -1;
      }
      const dateA = a.absenceDate || '';
      const dateB = b.absenceDate || '';
      return dateB.localeCompare(dateA);
    });

    setBatchQueue(absentsList);

    if (!silent) {
      if (absentsList.length === 0) {
        showNotification(
          targetScope === 'selected_date'
            ? `لم يتم العثور على أي تلميذ متغيب مسجل بتاريخ ${batchDate}.`
            : `لم يتم العثور على أي غياب مسجل في سجل الغياب الشهري حالياً.`
        );
      } else {
        const unsent = absentsList.filter((a) => !a.isSent).length;
        showNotification(
          `تم جلب ${absentsList.length} غياب مسجل في السجل (${unsent} في انتظار الإرسال).`
        );
      }
    }
  };

  const handleFetchTodayTardy = (silent = false, forceAll = false) => {
    const tardyList: QueueItem[] = [];
    const addedKeys = new Set<string>();
    const targetScope = forceAll ? 'all_absents' : batchScope;

    if (monthlyAbsenceStore) {
      const monthKeys = Object.keys(monthlyAbsenceStore).sort().reverse();
      monthKeys.forEach((mKey) => {
        if (targetScope === 'selected_date' && mKey !== batchDate.slice(0, 7)) return;
        const mData = monthlyAbsenceStore[mKey];
        if (!mData?.entries) return;

        students.forEach((s) => {
          if (batchClassFilter && s.className !== batchClassFilter) return;
          const entry = mData.entries[s.id];
          if (!entry?.dailyMarks) return;

          Object.entries(entry.dailyMarks).forEach(([slotKey, markVal]) => {
            if (markVal === 'l') {
              const parts = slotKey.split('-');
              if (parts.length >= 2) {
                const dayPadded = parts[0].padStart(2, '0');
                const period = parts[1].toUpperCase();
                const actualDate = `${mKey}-${dayPadded}`;
                if (targetScope === 'selected_date' && actualDate !== batchDate) return;

                const eventKey = `${s.id}_${actualDate}_${period}`;
                if (addedKeys.has(eventKey)) return;

                const periodDesc = period === 'AM' ? 'تأخر الصباح' : 'تأخر المساء';
                const sentLog = findSentLog(s.id, actualDate, 'tardiness');
                const isSent = Boolean(sentLog);

                tardyList.push({
                  student: s,
                  reason: `تأخر بتاريخ ${actualDate} (${periodDesc})`,
                  detail: `تأخر على الساعة ${batchTime} (${batchDelayDuration})`,
                  selected: !isSent,
                  isSent,
                  sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
                  sentDate: sentLog?.dateStr || sentLog?.absenceDate,
                  absenceDate: actualDate,
                });
                addedKeys.add(eventKey);
              }
            }
          });
        });
      });
    }

    // Also from entryPermissions for tardiness
    entryPermissions.forEach((p) => {
      if (batchClassFilter && p.className !== batchClassFilter) return;
      const actualDate = p.date || batchDate;
      if (targetScope === 'selected_date' && actualDate !== batchDate) return;

      if ((p.reason || '').includes('تأخر')) {
        const eventKey = `${p.studentId}_${actualDate}`;
        if (!addedKeys.has(eventKey)) {
          const st = students.find((s) => s.id === p.studentId);
          if (st) {
            const sentLog = findSentLog(st.id, actualDate, 'tardiness');
            const isSent = Boolean(sentLog);
            tardyList.push({
              student: st,
              reason: `إذن دخول بعد تأخر (${actualDate})`,
              detail: p.reason || `تأخر على الساعة ${p.time || batchTime}`,
              selected: !isSent,
              isSent,
              sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
              sentDate: sentLog?.dateStr || actualDate,
              absenceDate: actualDate,
            });
            addedKeys.add(eventKey);
          }
        }
      }
    });

    tardyList.sort((a, b) => {
      if (a.isSent !== b.isSent) return a.isSent ? 1 : -1;
      return (b.absenceDate || '').localeCompare(a.absenceDate || '');
    });

    setBatchQueue(tardyList);
    if (!silent) {
      if (tardyList.length === 0) {
        showNotification(
          targetScope === 'selected_date'
            ? `لم يتم العثور على أي متأخر مسجل بتاريخ ${batchDate}.`
            : `لم يتم العثور على أي متأخر مسجل في السجل حالياً.`
        );
      } else {
        showNotification(`تم جلب ${tardyList.length} متأخر بنجاح!`);
      }
    }
  };

  const handleFetchTodayInfractions = (silent = false) => {
    const list = behaviorRecords.filter((b) => {
      if (b.date !== batchDate) return false;
      if (batchClassFilter && b.className !== batchClassFilter) return false;
      return true;
    });

    const queue: QueueItem[] = [];
    list.forEach((b) => {
      const student = students.find((s) => s.id === b.studentId);
      if (student) {
        const sentLog = findSentLog(student.id, batchDate, 'behavior');
        const isSent = Boolean(sentLog);

        queue.push({
          student,
          reason: `مخالفة انضباطية: ${b.description || b.category}`,
          detail: b.description || b.category,
          selected: !isSent,
          isSent,
          sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
          sentDate: sentLog?.dateStr || sentLog?.absenceDate,
        });
      }
    });

    setBatchQueue(queue);
    if (!silent) {
      if (queue.length === 0) {
        showNotification(`لا توجد تقارير مخالفات مسجلة لتاريخ ${batchDate}.`);
      } else {
        showNotification(`تم جلب ${queue.length} مخالفة بنجاح!`);
      }
    }
  };

  // Auto-fetch whenever batch category, date, or class filter changes
  React.useEffect(() => {
    if (activeTab === 'batch_dispatch') {
      if (batchCategory === 'absence') {
        handleFetchTodayAbsents(true);
      } else if (batchCategory === 'tardiness') {
        handleFetchTodayTardy(true);
      } else if (batchCategory === 'behavior') {
        handleFetchTodayInfractions(true);
      }
    }
  }, [activeTab, batchCategory, batchDate, batchClassFilter]);

  const handleAddStudentManuallyToBatch = (studentId: string) => {
    const s = students.find((st) => st.id === studentId);
    if (!s) return;
    if (batchQueue.some((q) => q.student.id === s.id)) {
      showNotification('هذا التلميذ موجود بالفعل في القائمة.');
      return;
    }
    const defaultReason =
      batchCategory === 'absence'
        ? `تغيب بتاريخ ${batchDate} على الساعة ${batchTime}`
        : batchCategory === 'tardiness'
        ? `تأخر بتاريخ ${batchDate} (${batchDelayDuration})`
        : `مخالفة: ${batchInfractionType}`;

    const sentLog = findSentLog(s.id, batchDate, batchCategory);
    const isSent = Boolean(sentLog);

    setBatchQueue((prev) => [
      ...prev,
      {
        student: s,
        reason: defaultReason,
        detail: defaultReason,
        selected: !isSent,
        isSent,
        sentTime: sentLog?.timeStr || (sentLog?.createdAt ? sentLog.createdAt.slice(11, 16) : undefined),
        sentDate: sentLog?.dateStr || sentLog?.absenceDate,
      },
    ]);
    showNotification(`تمت إضافة ${s.lastName} ${s.firstName} إلى القائمة.`);
  };

  const handleSendSingleBatchRow = async (item: QueueItem, msgPreview: string) => {
    const phone = item.student.guardianPhone;
    if (!phone) {
      showNotification('رقم هاتف ولي الأمر غير متوفر.');
      return;
    }
    const cleanPhone = formatMoroccanPhoneForWhatsApp(phone);

    if (!waConnected || !window.mouainDesktop?.waSendMessage) {
      showNotification('⚠️ حساب الواتساب غير مربوط بعد! جاري فتح نافذة مسح رمز QR لربطه بهاتفك أولاً...');
      handleConnectWhatsApp();
      return;
    }

    setIsSendingBackground(true);
    let sendSucceeded = false;
    try {
      showNotification(`جاري إرسال الرسالة إلى ولي أمر ${item.student.lastName}...`);
      const res = await window.mouainDesktop.waSendMessage({ phone: cleanPhone, message: msgPreview });
      if (res.success) {
        sendSucceeded = true;
        showNotification(`✅ تم تسليم الرسالة بنجاح إلى ولي أمر ${item.student.lastName}!`);
      } else {
        showNotification(`❌ تعذر الإرسال: ${res.error || 'لم يتم إرسال الرسالة'}`);
      }
    } catch (err: any) {
      showNotification(`❌ خطأ أثناء الإرسال: ${err?.message || err}`);
    } finally {
      setIsSendingBackground(false);
    }

    if (!sendSucceeded) {
      return;
    }

    const targetDate = item.absenceDate || batchDate;
    const targetDetail = item.detail || batchTime;

    // Auto-log into Parent Contact Register only on real confirmed success!
    const newRecord: ParentContactRecord = {
      id: `pcontact-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentId: item.student.id,
      studentName: `${item.student.lastName} ${item.student.firstName}`.trim(),
      massarCode: item.student.massarCode || '',
      className: item.student.className || '',
      guardianName: item.student.guardianName || 'ولي الأمر',
      guardianPhone: item.student.guardianPhone || '',
      dateStr: todayIso,
      timeStr: nowTime,
      period: 'AM',
      contactReason: item.reason,
      absenceDate: targetDate,
      absenceTime: targetDetail,
      contactMethod: 'whatsapp',
      responseStatus: 'whatsapp_sent',
      parentStatement: `تم إرسال إشعار ${batchCategory === 'absence' ? 'غياب' : batchCategory === 'tardiness' ? 'تأخر' : 'مخالفة'} تاريخ ${targetDate} عبر الواتساب`,
      decision: 'notified',
      createdAt: new Date().toISOString(),
    };
    onSaveContactLog(newRecord);

    // Update this student in batchQueue so status becomes green immediately!
    setBatchQueue((prev) =>
      prev.map((q) =>
        q.student.id === item.student.id && (q.absenceDate ? q.absenceDate === item.absenceDate : true)
          ? { ...q, isSent: true, sentTime: nowTime, selected: false }
          : q
      )
    );
  };

  const selectedQueueItems = useMemo(() => {
    return batchQueue.filter((q) => q.selected);
  }, [batchQueue]);

  const unsentCount = useMemo(() => batchQueue.filter((q) => !q.isSent).length, [batchQueue]);
  const sentCount = useMemo(() => batchQueue.filter((q) => q.isSent).length, [batchQueue]);

  const displayQueue = useMemo(() => {
    if (!batchSearchStudent.trim()) return batchQueue;
    const q = batchSearchStudent.trim().toLowerCase();
    return batchQueue.filter(
      (item) =>
        `${item.student.lastName} ${item.student.firstName}`.toLowerCase().includes(q) ||
        (item.student.massarCode || '').toLowerCase().includes(q) ||
        (item.student.guardianName || '').toLowerCase().includes(q) ||
        (item.student.guardianPhone || '').includes(q) ||
        (item.reason || '').toLowerCase().includes(q) ||
        (item.absenceDate || '').includes(q)
    );
  }, [batchQueue, batchSearchStudent]);

  // Dispatch Runner Handlers
  const handleStartRunner = () => {
    if (selectedQueueItems.length === 0) {
      showNotification('المرجو تحديد تلميذ واحد على الأقل في القائمة.');
      return;
    }
    setRunnerIndex(0);
    setIsRunnerOpen(true);
  };

  const handleSendCurrentAndNext = async () => {
    const currentItem = selectedQueueItems[runnerIndex];
    if (!currentItem) return;

    const phone = currentItem.student.guardianPhone;
    const msg = generateBatchMessage(currentItem);

    if (!waConnected || !window.mouainDesktop?.waSendMessage) {
      showNotification('⚠️ حساب الواتساب غير مربوط بعد! جاري فتح نافذة مسح رمز QR لربطه بهاتفك أولاً...');
      handleConnectWhatsApp();
      return;
    }

    let sendSucceeded = false;
    if (phone) {
      const cleanPhone = formatMoroccanPhoneForWhatsApp(phone);
      setIsSendingBackground(true);
      try {
        showNotification(`جاري إرسال الرسالة إلى ولي أمر ${currentItem.student.lastName}...`);
        const sendRes = await window.mouainDesktop.waSendMessage({ phone: cleanPhone, message: msg });
        if (sendRes.success) {
          sendSucceeded = true;
          showNotification(`✅ تم إرسال الرسالة بنجاح إلى ولي أمر ${currentItem.student.lastName}!`);
        } else {
          showNotification(`❌ تعذر الإرسال: ${sendRes.error || 'لم يتم إرسال الرسالة'}`);
        }
      } catch (err: any) {
        showNotification(`❌ خطأ أثناء الإرسال: ${err?.message || err}`);
      } finally {
        setIsSendingBackground(false);
      }
    }

    if (!sendSucceeded) {
      return;
    }

    const targetDate = currentItem.absenceDate || batchDate;
    const targetDetail = currentItem.detail || batchTime;

    // Auto-log into Parent Contact Register!
    const newRecord: ParentContactRecord = {
      id: `pcontact-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentId: currentItem.student.id,
      studentName: `${currentItem.student.lastName} ${currentItem.student.firstName}`.trim(),
      massarCode: currentItem.student.massarCode || '',
      className: currentItem.student.className || '',
      guardianName: currentItem.student.guardianName || 'ولي الأمر',
      guardianPhone: currentItem.student.guardianPhone || '',
      dateStr: todayIso,
      timeStr: nowTime,
      period: 'AM',
      contactReason: currentItem.reason,
      absenceDate: targetDate,
      absenceTime: targetDetail,
      contactMethod: 'whatsapp',
      responseStatus: 'whatsapp_sent',
      parentStatement: `تم إرسال إشعار ${batchCategory === 'absence' ? 'غياب' : batchCategory === 'tardiness' ? 'تأخر' : 'مخالفة'} تاريخ ${targetDate} عبر الواتساب بنقرة واحدة`,
      decision: 'notified',
      createdAt: new Date().toISOString(),
    };
    onSaveContactLog(newRecord);

    // Mark this student as sent in batchQueue immediately
    setBatchQueue((prev) =>
      prev.map((q) =>
        q.student.id === currentItem.student.id && (q.absenceDate ? q.absenceDate === currentItem.absenceDate : true)
          ? { ...q, isSent: true, sentTime: nowTime, selected: false }
          : q
      )
    );

    if (runnerIndex + 1 < selectedQueueItems.length) {
      setRunnerIndex((prev) => prev + 1);
    } else {
      setIsRunnerOpen(false);
      showNotification('🎉 تم الانتهاء من إرسال جميع الرسائل وتوثيقها في السجل بنجاح!');
    }
  };

  const handleSavePhone = () => {
    if (!activeStudent) return;
    onUpdateStudentPhone?.(activeStudent.id, tempPhone.trim(), tempGuardianName.trim());
    setIsEditingPhone(false);
    showNotification(isFr ? 'Données tuteur mises à jour.' : 'تم تحديث بيانات ولي الأمر بنجاح.');
  };

  const handleSaveContactLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;

    const newRecord: ParentContactRecord = {
      id: `pcontact-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      studentId: activeStudent.id,
      studentName: `${activeStudent.lastName} ${activeStudent.firstName}`.trim(),
      massarCode: activeStudent.massarCode || '',
      className: activeStudent.className || '',
      guardianName: activeStudent.guardianName || tempGuardianName || 'ولي الأمر',
      guardianPhone: activeStudent.guardianPhone || tempPhone || '',
      dateStr,
      timeStr,
      period,
      contactReason: contactReason.trim() || `تغيب يوم ${absenceDate} على الساعة ${absenceTime}`,
      absenceDate,
      absenceTime,
      contactMethod,
      responseStatus,
      reasonCategory: responseStatus === 'answered' ? reasonCategory : undefined,
      parentStatement: parentStatement.trim(),
      decision,
      createdAt: new Date().toISOString(),
    };

    onSaveContactLog(newRecord);

    if (decision === 'justified' && onAutoJustifyAbsence) {
      onAutoJustifyAbsence(activeStudent.id, absenceDate, period);
    }

    setParentStatement('');
    showNotification(isFr ? 'Appel consigné avec succès.' : 'تم توثيق الاتصال وحفظ الاستجابة في السجل بنجاح.');
    setActiveTab('full_register');
  };

  const handlePrint = () => {
    printDocument({
      element: printAreaRef.current,
      title: isFr ? 'Registre_Contacts_Tuteurs' : 'سجل_الاتصال_بأولياء_الأمور',
    });
  };

  const getStatusBadge = (st: ParentContactResponseStatus, log?: ParentContactRecord) => {
    const overdue = log ? isOverdue48h(log) : (st === 'no_response_48h');

    if (overdue && st === 'whatsapp_sent') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-900 border border-rose-400 shadow-sm animate-pulse" title="انقضت مهلة 48 ساعة القانونية دون رد لتبرير الغياب">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
          <span>تجاوز 48 ساعة (عدم تجاوب)</span>
        </span>
      );
    }

    switch (st) {
      case 'whatsapp_audio':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-purple-100 text-purple-900 border border-purple-400 shadow-sm animate-pulse">
            <Mic className="w-3.5 h-3.5 text-purple-700" />
            <span>🎤 أرسل أوديو (صوتي)</span>
          </span>
        );
      case 'whatsapp_replied':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-teal-100 text-teal-900 border border-teal-400 shadow-sm">
            <MessageSquare className="w-3.5 h-3.5 text-teal-700" />
            <span>💬 رد كتابي من الولي</span>
          </span>
        );
      case 'no_response_48h':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-900 border border-rose-400 shadow-sm">
            <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
            <span>عدم التجاوب (تجاوز 48 ساعة)</span>
          </span>
        );
      case 'whatsapp_sent':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-800 border border-emerald-400 shadow-sm">
            <Clock className="w-3.5 h-3.5 text-emerald-600" />
            <span>🟢 في انتظار الرد</span>
          </span>
        );
      case 'answered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>تم الرد هاتفياً</span>
          </span>
        );
      case 'no_answer':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-300">
            <PhoneMissed className="w-3.5 h-3.5 text-amber-600" />
            <span>لم يرد هاتفياً</span>
          </span>
        );
      case 'closed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-300">
            <PhoneOff className="w-3.5 h-3.5 text-rose-600" />
            <span>الهاتف مقفل / غير متاح</span>
          </span>
        );
      case 'wrong_number':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-slate-200 text-slate-700 border border-slate-300">
            <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
            <span>رقم خاطئ</span>
          </span>
        );
      case 'in_person':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-800 border border-indigo-300">
            <User className="w-3.5 h-3.5 text-indigo-600" />
            <span>حضور شخصي للولي</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold bg-slate-100 text-slate-700">
            {st}
          </span>
        );
    }
  };

  const getDecisionBadge = (d: ParentContactDecision) => {
    switch (d) {
      case 'justified':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-300">
            مبرر ومقبول
          </span>
        );
      case 'unjustified':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-red-50 text-red-700 border border-red-300">
            غير مبرر
          </span>
        );
      case 'notified':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-teal-50 text-teal-700 border border-teal-300">
            تم إشعار الولي
          </span>
        );
      case 'medical_cert_promised':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-blue-50 text-blue-700 border border-blue-300">
            في انتظار الشهادة الطبية
          </span>
        );
      case 'summons_requested':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-purple-50 text-purple-700 border border-purple-300">
            مطلوب استدعاء الولي
          </span>
        );
      case 'follow_up_needed':
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-300">
            إعادة الاتصال لاحقاً
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-slate-50 text-slate-700 border border-slate-300">
            {d}
          </span>
        );
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 bg-slate-100 flex flex-col w-screen h-screen overflow-hidden text-right select-none animate-fadeIn"
    >
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-5 start-1/2 -translate-x-1/2 z-[70] bg-slate-900 text-white px-5 py-2.5 rounded-lg shadow-2xl border border-slate-700 text-xs font-bold flex items-center gap-2 animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notification}</span>
        </div>
      )}

      {/* TOP HEADER BAR */}
      <header className="shrink-0 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white px-4 sm:px-6 py-3 border-b-2 border-amber-500/80 shadow-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/20 text-amber-400 rounded-xl border border-amber-500/40 shadow-inner">
            <Phone className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                {isFr ? 'Registre des Appels et Contacts Parents' : 'سجل الاتصال بأولياء الأمور والمكالمات'}
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                صفحة إدارية رسمية
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 hidden sm:block">
              {isFr
                ? 'Consignation précise des appels, motif d’absence (date et heure), et réponses des tuteurs'
                : 'توثيق الاتصالات الهاتفية، والإرسال المجمع للواتساب (غياب، تأخر، مخالفات)، وتدوين استجابة الأولياء'}
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          {activeTab === 'full_register' && (
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer transition"
              title="طباعة السجل"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">طباعة السجل</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer transition hover:scale-105"
            title="الرجوع إلى القائمة الرئيسية"
          >
            <ArrowRight className="w-4 h-4" />
            <span>الرجوع للرئيسية</span>
          </button>
        </div>
      </header>

      {/* NAVIGATION TABS BAR (3 TABS) */}
      <div className="shrink-0 bg-slate-800 border-b border-slate-700 px-4 sm:px-6 flex items-center justify-between text-xs font-bold">
        <div className="flex items-center gap-2 pt-2">
          {/* Tab 1 */}
          <button
            type="button"
            onClick={() => setActiveTab('full_register')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-t-xl transition-all cursor-pointer ${
              activeTab === 'full_register'
                ? 'bg-slate-100 text-slate-900 font-black shadow-lg border-t-2 border-amber-500'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/80'
            }`}
          >
            <FileText className="w-4 h-4 text-blue-600" />
            <span>سجل جميع الاتصالات والمكالمات</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-900 font-bold">
              {contactLogs.length}
            </span>
          </button>

          {/* Tab 2: New Feature: Batch Dispatch */}
          <button
            type="button"
            onClick={() => setActiveTab('batch_dispatch')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-t-xl transition-all cursor-pointer ${
              activeTab === 'batch_dispatch'
                ? 'bg-slate-100 text-slate-900 font-black shadow-lg border-t-2 border-emerald-500'
                : 'text-emerald-400 hover:text-white hover:bg-slate-700/80'
            }`}
          >
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>الإرسال الآلي المجمع (واتساب)</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500 text-white font-bold animate-pulse">
              جديد
            </span>
          </button>

          {/* Tab 3 */}
          <button
            type="button"
            onClick={() => setActiveTab('new_call')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-t-xl transition-all cursor-pointer ${
              activeTab === 'new_call'
                ? 'bg-slate-100 text-slate-900 font-black shadow-lg border-t-2 border-amber-500'
                : 'text-slate-300 hover:text-white hover:bg-slate-700/80'
            }`}
          >
            <PlusCircle className="w-4 h-4 text-amber-400" />
            <span>تدوين اتصال أو مكالمة فردية</span>
          </button>
        </div>

        {/* School Info */}
        <div className="hidden md:flex items-center gap-2 text-slate-300 text-xs">
          <CalendarDays className="w-4 h-4 text-amber-400" />
          <span>المؤسسة: <strong className="text-white">{schoolInfo.institution || 'المؤسسة التعليمية'}</strong></span>
        </div>
      </div>

      {/* MAIN CONTENT AREA */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-100 space-y-4">
        {/* ======================================================== */}
        {/* TAB 1: FULL REGISTER TABLE & STATS                      */}
        {/* ======================================================== */}
        {activeTab === 'full_register' && (
          <div className="space-y-4 max-w-7xl mx-auto">
            {/* Top Stat Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3">
              <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-slate-500">إجمالي السجلات</div>
                  <div className="text-xl font-black text-slate-900">{stats.total}</div>
                </div>
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Phone className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-emerald-600">في انتظار الرد</div>
                  <div className="text-xl font-black text-emerald-700">{stats.whatsappSent}</div>
                </div>
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Clock className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-teal-600">ردود الواتساب (أوديو/نص)</div>
                  <div className="text-xl font-black text-teal-700">{stats.whatsappReplied}</div>
                </div>
                <div className="p-2 bg-teal-50 text-teal-600 rounded-lg">
                  <MessageSquare className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-rose-600">تجاوز 48 ساعة (عدم تجاوب)</div>
                  <div className="text-xl font-black text-rose-700">{stats.overdue48h}</div>
                </div>
                <div className="p-2 bg-rose-50 text-rose-600 rounded-lg">
                  <AlertTriangle className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-indigo-600">مبرر ومقبول</div>
                  <div className="text-xl font-black text-indigo-700">{stats.justified}</div>
                </div>
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
                  <Check className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-300 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold text-purple-600">مطلوب استدعاء</div>
                  <div className="text-xl font-black text-purple-700">{stats.summons}</div>
                </div>
                <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                  <ShieldAlert className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-sm flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                {/* Search */}
                <div className="relative flex-1 min-w-[190px]">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={regSearch}
                    onChange={(e) => setRegSearch(e.target.value)}
                    placeholder="بحث بالتلميذ، مسار، الهاتف، الرد..."
                    className="w-full ps-9 pe-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 bg-slate-50"
                  />
                  {regSearch && (
                    <button
                      type="button"
                      onClick={() => setRegSearch('')}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Month Filter */}
                <select
                  value={regMonth}
                  onChange={(e) => setRegMonth(e.target.value)}
                  className="px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 focus:outline-none"
                  title="تصفية السجلات حسب الشهر"
                >
                  <option value="all">📅 جميع الشهور</option>
                  {availableMonths.map((m) => (
                    <option key={m} value={m}>
                      شهر {m}
                    </option>
                  ))}
                </select>

                {/* Specific Date Filter */}
                <div className="flex items-center gap-1">
                  <input
                    type="date"
                    value={regDate}
                    onChange={(e) => setRegDate(e.target.value)}
                    className="px-2 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 focus:outline-none"
                    title="تصفية حسب يوم محدد"
                  />
                  {regDate && (
                    <button
                      type="button"
                      onClick={() => setRegDate('')}
                      className="p-1 text-slate-400 hover:text-slate-700 bg-slate-100 rounded"
                      title="إلغاء تصفية اليوم"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Class Filter */}
                <select
                  value={regClass}
                  onChange={(e) => setRegClass(e.target.value)}
                  className="px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 focus:outline-none"
                >
                  <option value="">جميع الأقسام</option>
                  {classesList.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                {/* Status Filter */}
                <select
                  value={regStatus}
                  onChange={(e) => setRegStatus(e.target.value)}
                  className="px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 focus:outline-none"
                >
                  <option value="all">جميع حالات الرد</option>
                  <option value="whatsapp_sent">🟢 إشعار واتساب مرسل (في انتظار الرد)</option>
                  <option value="whatsapp_replied">💬 رد كتابي من الولي</option>
                  <option value="whatsapp_audio">🎤 أرسل الولي أوديو (رسالة صوتية)</option>
                  <option value="no_response_48h">⚠️ تجاوز 48 ساعة (عدم التجاوب)</option>
                  <option value="answered">📞 تم الرد هاتفياً</option>
                  <option value="no_answer">📴 لم يرد / مقفل</option>
                  <option value="in_person">👤 حضور شخصي</option>
                </select>

                {/* Decision Filter */}
                <select
                  value={regDecision}
                  onChange={(e) => setRegDecision(e.target.value)}
                  className="px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50 focus:outline-none"
                >
                  <option value="all">جميع القرارات</option>
                  <option value="justified">مبرر ومقبول</option>
                  <option value="unjustified">غير مبرر</option>
                  <option value="medical_cert_promised">في انتظار الشهادة الطبية</option>
                  <option value="summons_requested">مطلوب استدعاء</option>
                  <option value="notified">تم إشعار الولي</option>
                  <option value="follow_up_needed">إعادة الاتصال لاحقاً</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Sync WhatsApp Replies Button */}
                <button
                  type="button"
                  onClick={handleSyncWhatsAppReplies}
                  disabled={isSyncingWa}
                  className="px-3.5 py-2 bg-gradient-to-r from-teal-600 to-emerald-600 hover:from-teal-700 hover:to-emerald-700 text-white text-xs font-black rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition hover:scale-105 disabled:opacity-50"
                  title="فحص محادثات الواتساب وجلب الردود والرسائل الصوتية وتحديث السجل تلقائياً"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingWa ? 'animate-spin' : ''}`} />
                  <span>{isSyncingWa ? 'جاري الفحص...' : 'مزامنة ردود الواتساب 🔄'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('batch_dispatch')}
                  className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition hover:scale-105"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>إرسال آلي مجمع</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('new_call')}
                  className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-lg shadow flex items-center gap-1.5 cursor-pointer transition"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>تدوين مكالمة</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3 py-2 bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1.5 cursor-pointer"
                  title="طباعة سجل الاتصالات"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
              </div>
            </div>

            {/* Printable Area & Full Table */}
            <div ref={printAreaRef} className="bg-white rounded-xl border border-slate-300 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="font-black text-sm text-slate-800 flex items-center gap-2">
                  <ListFilter className="w-4 h-4 text-blue-600" />
                  <span>جدول السجلات المفصل ({filteredAllLogs.length} سجل)</span>
                </div>
                <div className="text-[11px] text-slate-500 font-bold">
                  تاريخ التوليد: {new Date().toLocaleDateString('ar-MA')}
                </div>
              </div>

              {filteredAllLogs.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-3">
                  <PhoneMissed className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="font-bold text-sm">لا توجد سجلات مكالمات مطابقة لخيارات البحث الحالية.</p>
                  <div className="flex justify-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveTab('batch_dispatch')}
                      className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-xs font-bold shadow hover:bg-emerald-700 cursor-pointer"
                    >
                      بدء الإرسال الآلي المجمع
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('new_call')}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg text-xs font-bold shadow hover:bg-blue-700 cursor-pointer"
                    >
                      تسجيل مكالمة فردية
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-800 text-white font-black text-center border-b border-slate-700">
                        <th className="py-3 px-2 border-e border-slate-700 w-10">#</th>
                        <th className="py-3 px-3 border-e border-slate-700 text-right">التلميذ والقسم</th>
                        <th className="py-3 px-3 border-e border-slate-700 text-right">ولي الأمر والهاتف</th>
                        <th className="py-3 px-3 border-e border-slate-700 text-right bg-slate-850 text-amber-300">
                          سبب وتاريخ/ساعة الغياب
                        </th>
                        <th className="py-3 px-3 border-e border-slate-700">تاريخ وتوقيت الإجراء</th>
                        <th className="py-3 px-3 border-e border-slate-700">حالة التجاوب</th>
                        <th className="py-3 px-3 border-e border-slate-700 text-right">تصريح / رد الولي (أوديو أو كتابي)</th>
                        <th className="py-3 px-3 border-e border-slate-700">القرار والتصنيف السريع</th>
                        <th className="py-3 px-2 print:hidden w-16">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredAllLogs.map((log, idx) => (
                        <tr key={log.id} className="hover:bg-blue-50/50 transition-colors">
                          <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-400 border-e border-slate-200">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-3 border-e border-slate-200">
                            <div className="font-black text-slate-900">{log.studentName}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              القسم: <strong className="text-blue-800">{log.className}</strong> | مسار: {log.massarCode}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 border-e border-slate-200">
                            <div className="font-bold text-slate-800">{log.guardianName}</div>
                            <div className="mt-1 flex items-center gap-1.5" dir="ltr">
                              <span className="text-[11px] font-mono text-emerald-700 font-bold">
                                {log.guardianPhone || 'بدون هاتف'}
                              </span>
                              {log.guardianPhone && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenWhatsAppChat(log.guardianPhone)}
                                  className="p-1 text-emerald-600 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded border border-emerald-300 transition cursor-pointer"
                                  title="فتح المحادثة في الواتساب والاستماع للأوديو"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 border-e border-slate-200 bg-amber-50/40">
                            <div className="font-black text-slate-900">
                              {log.contactReason || `تغيب يوم ${log.absenceDate || log.dateStr} على الساعة ${log.absenceTime || 'غير محدد'}`}
                            </div>
                            <div className="text-[10px] text-amber-800 font-bold mt-0.5">
                              📅 التاريخ: {log.absenceDate || log.dateStr}{' '}
                              {log.absenceTime ? `| ⏰ التوقيت: ${log.absenceTime}` : ''}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center border-e border-slate-200 whitespace-nowrap">
                            <div className="font-mono text-slate-700 font-bold">{log.dateStr}</div>
                            <div className="text-[10px] text-slate-500 flex items-center justify-center gap-1 mt-0.5">
                              {log.contactMethod === 'whatsapp' ? (
                                <span className="text-emerald-600 font-bold">🟢 واتساب</span>
                              ) : (
                                <span className="text-blue-600 font-bold">📞 هاتف</span>
                              )}
                              <span>- {log.timeStr}</span>
                            </div>
                            {isOverdue48h(log) && (
                              <div className="mt-1">
                                <span className="inline-block text-[9px] font-black text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-300">
                                  ⚠️ انقضت 48 ساعة
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center border-e border-slate-200 whitespace-nowrap">
                            <div className="space-y-1">
                              {getStatusBadge(log.responseStatus, log)}
                              {log.responseStatus === 'whatsapp_sent' && (
                                <button
                                  type="button"
                                  onClick={() => handleFetchAudioForRecord(log)}
                                  className="w-full py-1.5 px-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white rounded-lg text-[10px] font-black flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md hover:scale-102"
                                  title="استخراج الأوديو الصوتي من محادثة الولي وتشغيله مباشرة"
                                >
                                  <Play className="w-3 h-3 fill-current text-amber-300" />
                                  <span>🔊 تشغيل أوديو الولي</span>
                                </button>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 border-e border-slate-200 max-w-xs">
                            {log.responseStatus === 'whatsapp_audio' ? (
                              <ParentVoiceNotePlayer
                                log={log}
                                onUpdateLog={onSaveContactLog}
                                showNotification={showNotification}
                              />
                            ) : log.responseStatus === 'whatsapp_replied' ? (
                              <div className="space-y-1 bg-teal-50/80 p-2 rounded-lg border border-teal-200">
                                <div className="text-xs font-semibold text-teal-950 leading-snug">
                                  «{log.responseContent || log.parentStatement || 'تم استلام رد عبر الواتساب'}»
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleOpenWhatsAppChat(log.guardianPhone)}
                                  className="inline-flex items-center gap-1 text-[10px] text-teal-700 hover:text-teal-900 font-black underline cursor-pointer"
                                >
                                  <MessageSquare className="w-2.5 h-2.5" />
                                  <span>عرض المحادثة كاملة في الواتساب</span>
                                </button>
                              </div>
                            ) : (
                              <div className="text-xs text-slate-700 leading-snug">
                                {log.parentStatement || <span className="text-slate-400 italic">لا يوجد تصريح مسجل</span>}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-2.5 text-center border-e border-slate-200">
                            <div>{getDecisionBadge(log.decision)}</div>
                            {/* 1-Click Excuse Classification Buttons */}
                            <div className="mt-2 pt-1 border-t border-slate-200 flex flex-wrap gap-1 justify-center">
                              <button
                                type="button"
                                onClick={() => handleQuickClassify(log, 'sick')}
                                className="px-1.5 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded text-[10px] font-bold transition cursor-pointer"
                                title="قبول التبرير: مرض / وعكة صحية واعتماده في السجل الشهري"
                              >
                                🩺 مرض
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickClassify(log, 'family')}
                                className="px-1.5 py-0.5 bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 rounded text-[10px] font-bold transition cursor-pointer"
                                title="قبول التبرير: ظرف عائلي واعتماده في السجل الشهري"
                              >
                                🏠 عائلي
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickClassify(log, 'promised_cert')}
                                className="px-1.5 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 rounded text-[10px] font-bold transition cursor-pointer"
                                title="تسجيل وعد بإحضار شهادة طبية"
                              >
                                📄 وعد بشهادة
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickClassify(log, 'unjustified')}
                                className="px-1.5 py-0.5 bg-red-50 hover:bg-red-100 text-red-800 border border-red-300 rounded text-[10px] font-bold transition cursor-pointer"
                                title="تسجيل الغياب كغير مبرر"
                              >
                                🚫 غير مبرر
                              </button>
                              <button
                                type="button"
                                onClick={() => handleQuickClassify(log, 'summons')}
                                className="px-1.5 py-0.5 bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 rounded text-[10px] font-bold transition cursor-pointer"
                                title="طلب استدعاء ولي الأمر"
                              >
                                ⚠️ استدعاء
                              </button>
                            </div>
                          </td>
                          <td className="py-2.5 px-2 text-center print:hidden">
                            <div className="flex items-center justify-center gap-1">
                              {log.guardianPhone && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenWhatsAppChat(log.guardianPhone)}
                                  className="p-1.5 text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded cursor-pointer transition"
                                  title="فتح المحادثة والاستماع للأوديو"
                                >
                                  <MessageSquare className="w-4 h-4" />
                                </button>
                              )}
                              {onDeleteContactLog && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm('هل أنت متأكد من حذف هذا السجل نهائياً؟')) {
                                      onDeleteContactLog(log.id);
                                    }
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer transition"
                                  title="حذف السجل"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: BATCH DISPATCH SYSTEM (الإرسال الآلي المجمع)      */}
        {/* ======================================================== */}
        {activeTab === 'batch_dispatch' && (
          <div className="max-w-7xl mx-auto space-y-4">
            {/* Supervisor Permanent Phone Card */}
            <div className="bg-gradient-to-r from-blue-950 via-indigo-900 to-slate-900 text-white p-3.5 rounded-2xl border border-blue-400/40 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 text-blue-300 rounded-xl border border-blue-400/30">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black text-white flex items-center gap-2">
                    <span>رقم هاتف الحراسة العامة / المؤسسة (يُحفظ مرة واحدة دائماً):</span>
                    <span className="text-[10px] text-amber-300 font-bold bg-amber-500/20 px-2 py-0.5 rounded border border-amber-400/30">
                      {effectiveInstitutionName}
                    </span>
                  </div>
                  <div className="text-[11px] text-blue-200 mt-0.5">
                    يُدمج تلقائياً في تذييل كل رسالة تذهب للآباء ليتواصلوا مباشرة مع الإدارة، ولا تحتاج لإعادة كتابته أبداً
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="tel"
                  value={supervisorPhone}
                  onChange={(e) => handleUpdateSupervisorPhone(e.target.value)}
                  placeholder="مثلاً: 0612345678"
                  className="px-3 py-1.5 text-xs font-mono font-black text-center bg-white text-slate-950 border-2 border-amber-400 rounded-lg w-full sm:w-44 focus:outline-none shadow-inner"
                  dir="ltr"
                />
                {supervisorPhone ? (
                  <span className="text-[11px] font-bold text-emerald-300 flex items-center gap-1 shrink-0 bg-emerald-950/60 px-2 py-1 rounded border border-emerald-500/40">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>محفوظ</span>
                  </span>
                ) : (
                  <span className="text-[10px] text-amber-300 font-bold shrink-0">
                    أدخل رقمك هنا
                  </span>
                )}
              </div>
            </div>

            {/* WhatsApp Silent Background Engine Connection Banner */}
            <div className={`p-4 rounded-xl border flex flex-col sm:flex-row items-center justify-between gap-3 shadow-sm transition-all ${
              waConnected
                ? 'bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-100 border-emerald-300'
                : 'bg-gradient-to-r from-amber-50 via-orange-50 to-amber-100 border-amber-300'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`p-2.5 rounded-xl shrink-0 ${
                  waConnected ? 'bg-emerald-600 text-white' : 'bg-amber-600 text-white'
                }`}>
                  {waConnected ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-black text-xs text-slate-900">
                      محرك الواتساب الصامت (بدون فتح متصفح):
                    </span>
                    {waConnected ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-emerald-600 text-white flex items-center gap-1 shadow-sm">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>متصل وجاهز للإرسال الصامت في الخلفية</span>
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-black bg-amber-600 text-white flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>غير مربوط (الربط بمسح QR لمرة واحدة)</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 font-medium">
                    {waConnected
                      ? 'جميع الرسائل سيتم إرسالها تلقائياً وصامتاً داخل التطبيق دون فتح أي نوافذ أو صفحات ويب خارجية.'
                      : 'امسح رمز QR لمرة واحدة فقط بحساب واتساب الإدارة لربط التطبيق وإرسال كل الرسائل صامتاً في الخلفية.'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                {waConnected ? (
                  <button
                    type="button"
                    onClick={handleDisconnectWhatsApp}
                    className="px-3 py-1.5 text-xs font-bold text-rose-700 bg-white hover:bg-rose-50 border border-rose-300 rounded-lg shadow-sm transition cursor-pointer"
                  >
                    قطع الارتباط
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isWaLoading}
                      onClick={handleConnectWhatsApp}
                      className="px-4 py-2 text-xs font-black text-white bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 rounded-xl shadow-md flex items-center gap-2 transition hover:scale-105 cursor-pointer disabled:opacity-50"
                    >
                      {isWaLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <QrCode className="w-4 h-4" />
                      )}
                      <span>ربط حساب الواتساب (مسح QR)</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDisconnectWhatsApp}
                      className="p-2 text-slate-500 hover:text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl shadow-sm transition cursor-pointer"
                      title="إعادة تعيين ومسح أي جلسة سابقة عالقة"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Top Config Card */}
            <div className="bg-white p-5 rounded-2xl border border-slate-300 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-black text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-600" />
                    <span>مركز الإرسال الآلي المجمع عبر الواتساب (مجاني 100%)</span>
                  </div>
                  <h2 className="text-lg font-black text-slate-900 mt-0.5">
                    إرسال إشعارات فورية لأولياء الأمور دون الحاجة للمكالمات الهاتفية
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded-lg text-xs font-black">
                    واتساب ويب مباشر مجاني
                  </span>
                </div>
              </div>

              {/* 3 Notification Category Buttons */}
              <div>
                <label className="text-xs font-black text-slate-800 block mb-2">
                  1. اختر نوع الإشعار المراد إرساله للأولياء:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => setBatchCategory('absence')}
                    className={`p-3.5 rounded-xl border-2 text-right transition-all cursor-pointer ${
                      batchCategory === 'absence'
                        ? 'bg-rose-50 border-rose-500 shadow-md ring-2 ring-rose-400/20'
                        : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm text-rose-900">🔴 إشعار غياب</span>
                      <span className="text-xs font-bold text-rose-600">حصص أو أيام</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      إخبار الولي بتسجيل غياب ابنه في حصة أو يوم معين وطلب توضيح السبب.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBatchCategory('tardiness')}
                    className={`p-3.5 rounded-xl border-2 text-right transition-all cursor-pointer ${
                      batchCategory === 'tardiness'
                        ? 'bg-amber-50 border-amber-500 shadow-md ring-2 ring-amber-400/20'
                        : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm text-amber-900">🟡 إشعار تأخر</span>
                      <span className="text-xs font-bold text-amber-600">وقت الوصول</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      إشعار الولي بتأخر التلميذ عن وقت الدخول وحثه على الانضباط الزمني.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBatchCategory('behavior')}
                    className={`p-3.5 rounded-xl border-2 text-right transition-all cursor-pointer ${
                      batchCategory === 'behavior'
                        ? 'bg-purple-50 border-purple-500 shadow-md ring-2 ring-purple-400/20'
                        : 'bg-slate-50 border-slate-200 hover:bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-sm text-purple-900">⚠️ إشعار مخالفة وسلوك</span>
                      <span className="text-xs font-bold text-purple-600">انضباط مدرسي</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-1">
                      إشعار بمخالفة (لوازم، تشويش، هندام...) وطلب الحضور لمناقشة الوضع.
                    </p>
                  </button>
                </div>
              </div>

              {/* Dynamic Settings per Category */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="font-black text-xs text-slate-800">
                  2. تفاصيل وتوقيت الإشعار:
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      📅 التاريخ المعني:
                    </label>
                    <input
                      type="date"
                      value={batchDate}
                      onChange={(e) => setBatchDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      ⏰ توقيت الحصة / الدخول:
                    </label>
                    <input
                      type="text"
                      value={batchTime}
                      onChange={(e) => setBatchTime(e.target.value)}
                      placeholder="مثلاً: 08:30"
                      className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white font-mono"
                    />
                  </div>

                  {batchCategory === 'tardiness' && (
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        ⏳ مدة التأخر التقريبية:
                      </label>
                      <input
                        type="text"
                        value={batchDelayDuration}
                        onChange={(e) => setBatchDelayDuration(e.target.value)}
                        placeholder="مثلاً: 20 دقيقة..."
                        className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                      />
                    </div>
                  )}

                  {batchCategory === 'behavior' && (
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        نوع المخالفة الشائعة:
                      </label>
                      <select
                        value={batchInfractionType}
                        onChange={(e) => setBatchInfractionType(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="عدم إحضار اللوازم المدرسية">عدم إحضار اللوازم</option>
                        <option value="التشويش المتكرر داخل الفصل">تشويش داخل الفصل</option>
                        <option value="عدم احترام الهندام أو الوزرة">عدم احترام الهندام</option>
                        <option value="مغادرة الحصة دون إذن مسبق">مغادرة الفصل دون إذن</option>
                        <option value="سلوك غير لائق وإثارة الفوضى">سلوك غير لائق</option>
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      تصفية بحسب القسم:
                    </label>
                    <select
                      value={batchClassFilter}
                      onChange={(e) => setBatchClassFilter(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">جميع الأقسام</option>
                      {classesList.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 1-CLICK MAGIC BUTTONS */}
                <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-200">
                  {batchCategory === 'absence' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchScope('all_absents');
                          handleFetchTodayAbsents(false, true);
                        }}
                        className="px-4 py-2 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-black text-xs rounded-lg shadow flex items-center gap-2 cursor-pointer transition hover:scale-105"
                      >
                        <Zap className="w-4 h-4 text-amber-300" />
                        <span>جلب جميع الغيابات المسجلة بالسجل الشهري (بما فيها الأيام السابقة) ⚡</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchScope('selected_date');
                          handleFetchTodayAbsents(false, false);
                        }}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>تاريخ ({batchDate}) فقط</span>
                      </button>
                    </>
                  )}

                  {batchCategory === 'tardiness' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchScope('all_absents');
                          handleFetchTodayTardy(false, true);
                        }}
                        className="px-4 py-2 bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white font-black text-xs rounded-lg shadow flex items-center gap-2 cursor-pointer transition hover:scale-105"
                      >
                        <Zap className="w-4 h-4 text-white" />
                        <span>جلب جميع المتأخرين المسجلين بالسجل ⚡</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBatchScope('selected_date');
                          handleFetchTodayTardy(false, false);
                        }}
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <span>تاريخ ({batchDate}) فقط</span>
                      </button>
                    </>
                  )}

                  {batchCategory === 'behavior' && (
                    <button
                      type="button"
                      onClick={() => handleFetchTodayInfractions(false)}
                      className="px-4 py-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white font-black text-xs rounded-lg shadow flex items-center gap-2 cursor-pointer transition hover:scale-105"
                    >
                      <Zap className="w-4 h-4 text-amber-300" />
                      <span>جلب مخالفات اليوم ({batchDate}) تلقائياً بنقرة واحدة ⚡</span>
                    </button>
                  )}

                  {/* Search Student in list */}
                  <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-xs">
                    <Search className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="بحث باسم التلميذ أو مسار..."
                      value={batchSearchStudent}
                      onChange={(e) => setBatchSearchStudent(e.target.value)}
                      className="w-36 text-xs bg-transparent outline-none font-bold text-slate-800"
                    />
                    {batchSearchStudent && (
                      <button
                        type="button"
                        onClick={() => setBatchSearchStudent('')}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  {/* Add Manual Student dropdown */}
                  <div className="flex-1 min-w-[200px] flex items-center gap-2">
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) handleAddStudentManuallyToBatch(e.target.value);
                      }}
                      className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="">+ إضافة تلميذ آخر يدوياً إلى القائمة...</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.lastName} {s.firstName} ({s.className})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Queue Table Card */}
            <div className="bg-white rounded-2xl border border-slate-300 shadow-sm overflow-hidden">
              <div className="p-4 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="font-black text-sm text-slate-900 flex items-center gap-1.5 me-2">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>قائمة المتغيبين والإشعارات</span>
                  </div>

                  {/* Scope Switcher: All registered absents vs selected date */}
                  <div className="flex items-center gap-1 bg-slate-200 p-0.5 rounded-lg text-xs font-bold me-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBatchScope('all_absents');
                        handleFetchTodayAbsents(false, true);
                      }}
                      className={`px-3 py-1 rounded-md transition cursor-pointer ${
                        batchScope === 'all_absents'
                          ? 'bg-blue-700 text-white font-black shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      جميع غيابات السجل الشهري (بما فيها الأيام السابقة)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBatchScope('selected_date');
                        handleFetchTodayAbsents(false, false);
                      }}
                      className={`px-3 py-1 rounded-md transition cursor-pointer ${
                        batchScope === 'selected_date'
                          ? 'bg-white text-slate-950 font-black shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      تاريخ {batchDate} فقط
                    </button>
                  </div>

                  <span className="px-2.5 py-1 bg-slate-200 text-slate-800 rounded-lg text-xs font-black">
                    المجموع: {batchQueue.length}
                  </span>
                  <span className="px-2.5 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-black">
                    لم يُرسل بعد: {unsentCount}
                  </span>
                  <span className="px-2.5 py-1 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-lg text-xs font-black">
                    تم الإرسال: {sentCount}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setBatchQueue((prev) => prev.map((q) => ({ ...q, selected: !q.isSent })));
                    }}
                    className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-xs font-black cursor-pointer shadow-xs transition"
                    title="تحديد التلاميذ الذين لم يتم إرسال إشعار لهم بعد"
                  >
                    تحديد غير المرسل إليهم ({unsentCount})
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const allSelected = batchQueue.every((q) => q.selected);
                      setBatchQueue((prev) => prev.map((q) => ({ ...q, selected: !allSelected })));
                    }}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-lg cursor-pointer"
                  >
                    {batchQueue.every((q) => q.selected) ? 'إلغاء التحديد' : 'تحديد الكل'}
                  </button>

                  <button
                    type="button"
                    disabled={selectedQueueItems.length === 0}
                    onClick={handleStartRunner}
                    className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition hover:scale-105 disabled:opacity-50 disabled:pointer-events-none"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>بدء الإرسال المتتابع المجمع ({selectedQueueItems.length}) 🚀</span>
                  </button>
                </div>
              </div>

              {batchQueue.length === 0 ? (
                <div className="py-16 text-center text-slate-400 space-y-3">
                  <Zap className="w-12 h-12 mx-auto text-slate-300" />
                  <p className="font-bold text-sm text-slate-600">
                    لا يوجد أي تلميذ مسجل لتاريخ {batchDate}. يمكنك تغيير التاريخ أو القسم، أو إضافة تلميذ يدوياً.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-800 text-white font-black text-center">
                        <th className="py-3 px-3 w-10">تحديد</th>
                        <th className="py-3 px-3 text-right">التلميذ والقسم</th>
                        <th className="py-3 px-3 text-right">ولي الأمر وهاتف الواتساب</th>
                        <th className="py-3 px-3 text-right">سبب الإشعار والتفاصيل</th>
                        <th className="py-3 px-3 text-center">حالة إشعار الواتساب</th>
                        <th className="py-3 px-3 text-right">معاينة الرسالة الجاهزة</th>
                        <th className="py-3 px-2 w-32 text-center">إجراء</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {displayQueue.map((item, idx) => {
                        const hasPhone = Boolean(item.student.guardianPhone);
                        const msgPreview = generateBatchMessage(item);

                        return (
                          <tr
                            key={`${item.student.id}_${item.absenceDate || ''}_${idx}`}
                            className={`transition-colors ${
                              item.isSent
                                ? 'bg-slate-50/70'
                                : item.selected
                                ? 'bg-emerald-50/40'
                                : 'bg-white'
                            }`}
                          >
                            <td className="py-3 px-3 text-center border-e border-slate-200">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                onChange={(e) => {
                                  const checked = e.target.checked;
                                  setBatchQueue((prev) =>
                                    prev.map((q) =>
                                      q.student.id === item.student.id &&
                                      (q.absenceDate ? q.absenceDate === item.absenceDate : true)
                                        ? { ...q, selected: checked }
                                        : q
                                    )
                                  );
                                }}
                                className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                              />
                            </td>
                            <td className="py-3 px-3 border-e border-slate-200">
                              <div className="font-black text-slate-900">
                                {item.student.lastName} {item.student.firstName}
                              </div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                القسم: <strong className="text-blue-800">{item.student.className}</strong> | مسار: {item.student.massarCode}
                              </div>
                            </td>
                            <td className="py-3 px-3 border-e border-slate-200">
                              <div className="font-bold text-slate-800">
                                {item.student.guardianName || 'ولي الأمر'}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                {hasPhone ? (
                                  <span className="font-mono text-emerald-800 font-black text-[11px]" dir="ltr">
                                    {item.student.guardianPhone}
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-rose-600 font-bold bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                                    ⚠️ لا يوجد رقم هاتف
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3 px-3 border-e border-slate-200">
                              <div className="font-bold text-slate-800 text-[11px]">
                                {item.reason}
                              </div>
                              {item.absenceDate && (
                                <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 w-fit">
                                  <Calendar className="w-3 h-3 text-blue-600 shrink-0" />
                                  <span>تاريخ الغياب: {item.absenceDate}</span>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 border-e border-slate-200 text-center whitespace-nowrap">
                              {item.isSent ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300 shadow-xs">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>تم الإرسال {item.sentTime ? `(${item.sentTime})` : ''}</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 text-amber-900 border border-amber-300 shadow-xs">
                                  <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>لم يُرسل بعد</span>
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-3 border-e border-slate-200 max-w-md">
                              <div className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed bg-white p-1.5 rounded border border-slate-200 font-sans">
                                {msgPreview}
                              </div>
                            </td>
                            <td className="py-3 px-2 text-center whitespace-nowrap">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!hasPhone || isSendingBackground}
                                  onClick={() => handleSendSingleBatchRow(item, msgPreview)}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-black transition flex items-center gap-1 cursor-pointer shadow-xs ${
                                    !hasPhone
                                      ? 'bg-slate-200 text-slate-400 pointer-events-none'
                                      : item.isSent
                                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300'
                                      : 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white'
                                  }`}
                                  title={item.isSent ? 'تم الإرسال سابقاً، اضغط لإعادة الإرسال' : 'إرسال فوري لهذا التلميذ'}
                                >
                                  {isSendingBackground ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : item.isSent ? (
                                    <>
                                      <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
                                      <span className="text-[11px]">إعادة إرسال</span>
                                    </>
                                  ) : (
                                    <>
                                      <Send className="w-3.5 h-3.5" />
                                      <span className="text-[11px]">إرسال الآن</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setBatchQueue((prev) =>
                                      prev.filter(
                                        (q) =>
                                          !(
                                            q.student.id === item.student.id &&
                                            (q.absenceDate ? q.absenceDate === item.absenceDate : true)
                                          )
                                      )
                                    );
                                  }}
                                  className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded cursor-pointer transition"
                                  title="حذف من القائمة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: INDIVIDUAL CALL / CONTACT LOG FORM                */}
        {/* ======================================================== */}
        {activeTab === 'new_call' && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* RIGHT COLUMN: Student Selection & Guardian Contact Card (5 cols) */}
            <div className="lg:col-span-5 space-y-4">
              {/* Student Finder */}
              <div className="bg-white p-4 rounded-xl border border-slate-300 shadow-sm space-y-3">
                <div className="font-black text-sm text-slate-800 flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-1.5">
                    <User className="w-4 h-4 text-blue-600" />
                    <span>اختيار التلميذ المعني بالاتصال</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-500">
                    {filteredStudents.length} تلميذ
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">القسم:</label>
                    <select
                      value={selectedClass}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50"
                    >
                      <option value="">جميع الأقسام</option>
                      {classesList.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">بحث سريع:</label>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="الاسم أو مسار..."
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">حدد التلميذ:</label>
                  <select
                    value={activeStudent?.id || ''}
                    onChange={(e) => setSelectedStudentId(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-bold border-2 border-blue-500 rounded-lg bg-blue-50/40 text-blue-950 focus:outline-none"
                  >
                    {filteredStudents.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.lastName} {s.firstName} ({s.className}) - {s.massarCode}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Active Student Contact Card */}
              {activeStudent && (
                <div className="bg-white p-5 rounded-xl border border-slate-300 shadow-sm space-y-4">
                  <div className="border-b border-slate-200 pb-3 flex items-start justify-between">
                    <div>
                      <div className="text-xs font-bold text-blue-700">بطاقة التلميذ وولي الأمر</div>
                      <h3 className="text-base font-black text-slate-900 mt-0.5">
                        {activeStudent.lastName} {activeStudent.firstName}
                      </h3>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        القسم: <strong className="text-slate-800">{activeStudent.className}</strong> | مسار: {activeStudent.massarCode}
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs font-bold">
                      {activeStudent.gender === 'F' ? 'أنثى' : 'ذكر'}
                    </span>
                  </div>

                  {/* Guardian Phone & Info */}
                  <div className="bg-gradient-to-br from-slate-50 to-blue-50/40 p-4 rounded-xl border border-blue-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600">ولي الأمر المسجل:</span>
                      {!isEditingPhone && (
                        <button
                          type="button"
                          onClick={() => setIsEditingPhone(true)}
                          className="text-[11px] font-bold text-blue-700 hover:underline cursor-pointer"
                        >
                          تعديل الهاتف / الولي
                        </button>
                      )}
                    </div>

                    {isEditingPhone ? (
                      <div className="space-y-2 pt-1 border-t border-blue-200">
                        <input
                          type="text"
                          value={tempGuardianName}
                          onChange={(e) => setTempGuardianName(e.target.value)}
                          placeholder="اسم ولي الأمر (الأب / الأم)..."
                          className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded bg-white font-bold"
                        />
                        <input
                          type="tel"
                          value={tempPhone}
                          onChange={(e) => setTempPhone(e.target.value)}
                          placeholder="رقم الهاتف مثلاً: 0612345678"
                          className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded bg-white font-bold"
                        />
                        <div className="flex gap-2 justify-end">
                          <button
                            type="button"
                            onClick={() => setIsEditingPhone(false)}
                            className="px-2.5 py-1 text-xs font-bold bg-slate-200 text-slate-700 rounded cursor-pointer"
                          >
                            إلغاء
                          </button>
                          <button
                            type="button"
                            onClick={handleSavePhone}
                            className="px-3 py-1 text-xs font-bold bg-blue-700 text-white rounded cursor-pointer"
                          >
                            حفظ
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-black text-sm text-slate-900">
                          {activeStudent.guardianName || tempGuardianName || 'ولي الأمر (غير محدد)'}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-1">
                          <span className="font-mono text-base font-black text-emerald-800 tracking-wider" dir="ltr">
                            {activeStudent.guardianPhone || tempPhone || 'لا يوجد هاتف مسجل'}
                          </span>
                          {activeStudent.guardianPhone && (
                            <button
                              type="button"
                              onClick={handleCopyPhone}
                              className="p-1.5 text-slate-500 hover:text-slate-800 rounded bg-white border border-slate-200 cursor-pointer shadow-xs"
                              title="نسخ رقم الهاتف"
                            >
                              {copiedPhone ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Quick Call & WhatsApp Buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-blue-200">
                      <a
                        href={activeStudent.guardianPhone ? `tel:${activeStudent.guardianPhone}` : '#'}
                        onClick={() => setContactMethod('phone')}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-black rounded-lg shadow-sm transition ${
                          activeStudent.guardianPhone
                            ? 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                            : 'bg-slate-200 text-slate-400 pointer-events-none'
                        }`}
                      >
                        <Phone className="w-4 h-4" />
                        <span>اتصال هاتفي</span>
                      </a>

                      <button
                        type="button"
                        disabled={!activeStudent.guardianPhone || isSendingBackground}
                        onClick={async () => {
                          if (!activeStudent?.guardianPhone) {
                            showNotification('رقم هاتف ولي الأمر غير مسجل.');
                            return;
                          }
                          const cleanPhone = formatMoroccanPhoneForWhatsApp(activeStudent.guardianPhone);
                          const phoneFooter = supervisorPhone.trim()
                            ? `\nللتواصل المباشر مع الحراسة العامة يرجى الاتصال على الرقم: ${supervisorPhone.trim()}`
                            : '';
                          const message = `السلام عليكم ورحمة الله،\nتحية طيبة من إدارة ${effectiveInstitutionName}.\nنخبركم بتسجيل غياب ابنكم(تكم) ${activeStudent.lastName} ${activeStudent.firstName} (القسم: ${activeStudent.className}) يوم ${absenceDate} على الساعة ${absenceTime}.\nيرجى منكم التواصل مع الحراسة العامة لتوضيح سبب الغياب وتسوية وضعيته.${phoneFooter}\nوشكراً لتعاونكم.`;
                          
                          if (waConnected && window.mouainDesktop?.waSendMessage) {
                            setIsSendingBackground(true);
                            try {
                              showNotification(`جاري إرسال الرسالة إلى ولي أمر ${activeStudent.lastName} في الخلفية...`);
                              const res = await window.mouainDesktop.waSendMessage({ phone: cleanPhone, message });
                              if (res.success) {
                                showNotification(`✅ تم إرسال رسالة الواتساب بنجاح في الخلفية دون فتح المتصفح!`);
                              } else {
                                showNotification(`تنبيه: ${res.error || 'تعذر الإرسال الصامت'} - جاري الفتح في المتصفح.`);
                                const encoded = encodeURIComponent(message);
                                window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
                              }
                            } catch {
                              const encoded = encodeURIComponent(message);
                              window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
                            } finally {
                              setIsSendingBackground(false);
                            }
                          } else {
                            const encoded = encodeURIComponent(message);
                            window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank');
                          }
                          setContactMethod('whatsapp');
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-black rounded-lg shadow-sm transition ${
                          activeStudent.guardianPhone
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                            : 'bg-slate-200 text-slate-400 pointer-events-none'
                        }`}
                      >
                        {isSendingBackground ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <MessageSquare className="w-4 h-4" />
                        )}
                        <span>{waConnected ? 'إرسال صامت بالواتساب' : 'رسالة واتساب'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* LEFT COLUMN: Call Logging Form & Absence Reason Details (7 cols) */}
            <div className="lg:col-span-7">
              <form onSubmit={handleSaveContactLog} className="bg-white p-5 sm:p-6 rounded-xl border border-slate-300 shadow-sm space-y-5">
                <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-100 text-blue-700 rounded-lg">
                      <Phone className="w-4 h-4" />
                    </div>
                    <h3 className="font-black text-base text-slate-900">
                      استمارة تدوين سبب الاتصال ورد ولي الأمر
                    </h3>
                  </div>
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded border border-amber-300">
                    توثيق رسمي للغياب
                  </span>
                </div>

                {/* SECTION 1: سبب الاتصال وتفاصيل الغياب (باليوم والساعة) */}
                <div className="bg-amber-50/60 p-4 rounded-xl border-2 border-amber-300/80 space-y-3">
                  <div className="font-black text-xs text-amber-950 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-700" />
                    <span>سبب الاتصال وتفاصيل الغياب (اليوم والساعة / الحصة):</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        📅 تاريخ الغياب المعني:
                      </label>
                      <input
                        type="date"
                        value={absenceDate}
                        onChange={(e) => {
                          setAbsenceDate(e.target.value);
                          setContactReason(`تغيب عن حصة على الساعة ${absenceTime} بتاريخ ${e.target.value}`);
                        }}
                        className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                        required
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-700 block mb-1">
                        ⏰ وقت أو حصة الغياب:
                      </label>
                      <input
                        type="text"
                        value={absenceTime}
                        onChange={(e) => {
                          setAbsenceTime(e.target.value);
                          setContactReason(`تغيب على الساعة ${e.target.value} بتاريخ ${absenceDate}`);
                        }}
                        placeholder="مثلاً: 08:30 - 09:30 أو الحصة الأولى..."
                        className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-white"
                        required
                      />
                    </div>
                  </div>

                  {/* Quick Hour / Session Selectors */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">
                      اختيار سريع لوقت أو حصة الغياب:
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('08:30 - 09:30', 'تغيب عن الحصة 1')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        الحصة 1 (08:30)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('09:30 - 10:30', 'تغيب عن الحصة 2')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        الحصة 2 (09:30)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('10:30 - 11:30', 'تغيب عن الحصة 3')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        الحصة 3 (10:30)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('11:30 - 12:30', 'تغيب عن الحصة 4')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        الحصة 4 (11:30)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('الفترة الصباحية (08:30 - 12:30)', 'تغيب عن الفترة الصباحية')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        الفترة الصباحية
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('الفترة المسائية (14:30 - 18:30)', 'تغيب عن الفترة المسائية')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        الفترة المسائية
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSetQuickAbsence('كامل اليوم', 'تغيب غير مبرر لكامل اليوم')}
                        className="px-2 py-1 text-[11px] font-bold bg-white hover:bg-amber-100 border border-slate-300 rounded cursor-pointer"
                      >
                        اليوم بأكمله
                      </button>
                    </div>
                  </div>

                  {/* Explicit Reason Field */}
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      نص سبب الاتصال الموجه لولي الأمر:
                    </label>
                    <input
                      type="text"
                      value={contactReason}
                      onChange={(e) => setContactReason(e.target.value)}
                      placeholder="مثلاً: تغيب يوم 28 نونبر على الساعة 08:30 دون إذن مسبق..."
                      className="w-full px-3 py-2 text-xs font-bold border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-amber-500"
                      required
                    />
                  </div>
                </div>

                {/* SECTION 2: وسيلة الاتصال وتوقيت المكالمة */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">تاريخ المكالمة:</label>
                    <input
                      type="date"
                      value={dateStr}
                      onChange={(e) => setDateStr(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">ساعة المكالمة:</label>
                    <input
                      type="time"
                      value={timeStr}
                      onChange={(e) => setTimeStr(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-600 block mb-1">وسيلة الاتصال:</label>
                    <select
                      value={contactMethod}
                      onChange={(e) => setContactMethod(e.target.value as ParentContactMethod)}
                      className="w-full px-3 py-1.5 text-xs font-bold border border-slate-300 rounded-lg bg-slate-50"
                    >
                      <option value="phone">📞 مكالمة هاتفية</option>
                      <option value="whatsapp">🟢 رسالة واتساب</option>
                      <option value="in_person">👤 حضور شخصي للولي</option>
                    </select>
                  </div>
                </div>

                {/* SECTION 3: حالة استجابة ورد ولي الأمر */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-800 block">
                    حالة استجابة ولي الأمر (هل رد أم لا؟):
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    <button
                      type="button"
                      onClick={() => setResponseStatus('answered')}
                      className={`p-2.5 rounded-lg border text-xs font-black text-center cursor-pointer transition ${
                        responseStatus === 'answered'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      تم الرد والاستجابة
                    </button>
                    <button
                      type="button"
                      onClick={() => setResponseStatus('no_answer')}
                      className={`p-2.5 rounded-lg border text-xs font-black text-center cursor-pointer transition ${
                        responseStatus === 'no_answer'
                          ? 'bg-amber-50 border-amber-500 text-amber-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      لم يرد على الهاتف
                    </button>
                    <button
                      type="button"
                      onClick={() => setResponseStatus('closed')}
                      className={`p-2.5 rounded-lg border text-xs font-black text-center cursor-pointer transition ${
                        responseStatus === 'closed'
                          ? 'bg-rose-50 border-rose-500 text-rose-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      الهاتف مقفل / غير متاح
                    </button>
                    <button
                      type="button"
                      onClick={() => setResponseStatus('wrong_number')}
                      className={`p-2.5 rounded-lg border text-xs font-black text-center cursor-pointer transition ${
                        responseStatus === 'wrong_number'
                          ? 'bg-slate-200 border-slate-400 text-slate-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      رقم خاطئ
                    </button>
                    <button
                      type="button"
                      onClick={() => setResponseStatus('in_person')}
                      className={`p-2.5 rounded-lg border text-xs font-black text-center cursor-pointer transition ${
                        responseStatus === 'in_person'
                          ? 'bg-indigo-50 border-indigo-500 text-indigo-800 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      حضور شخصي
                    </button>
                  </div>
                </div>

                {/* SECTION 4: ماذا قال الأب / تصريح ولي الأمر */}
                {responseStatus === 'answered' && (
                  <div className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-black text-slate-800">
                        تصريح ولي الأمر (ماذا قال الأب / الأم عند الاتصال به؟):
                      </label>
                      <select
                        value={reasonCategory}
                        onChange={(e) => setReasonCategory(e.target.value as AbsenceParentReason)}
                        className="px-2.5 py-1 text-xs font-bold border border-slate-300 rounded bg-white"
                      >
                        <option value="sick">مرض التلميذ</option>
                        <option value="family">ظرف عائلي طارئ</option>
                        <option value="travel">سفر خارج المدينة</option>
                        <option value="unaware">الأب لم يكن على علم بالغياب</option>
                        <option value="other">عذر أو سبب آخر</option>
                      </select>
                    </div>

                    <textarea
                      rows={3}
                      value={parentStatement}
                      onChange={(e) => setParentStatement(e.target.value)}
                      placeholder="دوّن بالتفصيل تصريح ولي الأمر (مثلاً: قال الأب أن التلميذ أصيب بوعكة صحية وسيحضر الشهادة الطبية غداً صباحاً...)"
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                {/* SECTION 5: القرار الإداري المتخذ */}
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-800 block">
                    القرار والإجراء الإداري المتخذ:
                  </label>
                  <select
                    value={decision}
                    onChange={(e) => setDecision(e.target.value as ParentContactDecision)}
                    className="w-full px-3 py-2 text-xs font-black border-2 border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:border-blue-600"
                  >
                    <option value="justified">✅ تبرير الغياب وقبول العذر</option>
                    <option value="medical_cert_promised">⏳ تعليق التبرير في انتظار إحضار الشهادة الطبية</option>
                    <option value="unjustified">❌ تسجيل غياب غير مبرر (العذر غير مقبول)</option>
                    <option value="summons_requested">⚠️ مطلوب استدعاء ولي الأمر إلى الإدارة</option>
                    <option value="follow_up_needed">🔄 إعادة الاتصال بولي الأمر في وقت لاحق</option>
                  </select>
                </div>

                {/* Submit Button */}
                <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => setActiveTab('full_register')}
                    className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    إلغاء والعودة للسجل
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-black text-xs rounded-lg shadow-md flex items-center gap-2 cursor-pointer transition hover:scale-105"
                  >
                    <Save className="w-4 h-4" />
                    <span>حفظ وتوثيق المكالمة في السجل</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* SEQUENTIAL WHATSAPP RUNNER MODAL                         */}
      {/* ======================================================== */}
      {isRunnerOpen && selectedQueueItems[runnerIndex] && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-2xl shadow-2xl border-2 border-emerald-500 w-full max-w-lg p-6 space-y-4 text-right">
            {/* Runner Header */}
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 bg-emerald-100 text-emerald-800 rounded-lg font-black text-xs">
                  {runnerIndex + 1} / {selectedQueueItems.length}
                </span>
                <div>
                  <h3 className="font-black text-base text-slate-900">
                    طابور الإرسال الآلي للواتساب
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    إرسال متتابع بنقرة واحدة وتوثيق فوري في السجل
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsRunnerOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{
                  width: `${((runnerIndex + 1) / selectedQueueItems.length) * 100}%`,
                }}
              />
            </div>

            {/* Current Student Card */}
            {(() => {
              const cur = selectedQueueItems[runnerIndex];
              const msg = generateBatchMessage(cur);
              const hasPhone = Boolean(cur.student.guardianPhone);

              return (
                <div className="space-y-3">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <div className="text-xs text-blue-700 font-bold">التلميذ المعني حالياً:</div>
                    <div className="text-base font-black text-slate-900">
                      {cur.student.lastName} {cur.student.firstName}
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      القسم: <strong className="text-slate-800">{cur.student.className}</strong> | ولي الأمر: {cur.student.guardianName || 'ولي الأمر'}
                    </div>
                    <div className="mt-1 font-mono text-sm font-black text-emerald-700" dir="ltr">
                      {cur.student.guardianPhone || '⚠️ بدون رقم هاتف'}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-1">معاينة الرسالة:</div>
                    <div className="p-3 bg-white border border-slate-300 rounded-xl text-xs text-slate-700 leading-relaxed font-sans max-h-36 overflow-y-auto whitespace-pre-wrap">
                      {msg}
                    </div>
                  </div>

                  {/* Runner Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t">
                    <button
                      type="button"
                      onClick={() => {
                        if (runnerIndex + 1 < selectedQueueItems.length) {
                          setRunnerIndex((prev) => prev + 1);
                        } else {
                          setIsRunnerOpen(false);
                        }
                      }}
                      className="px-3 py-2 text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      تخطي هذا التلميذ ↷
                    </button>

                    <button
                      type="button"
                      disabled={!hasPhone || isSendingBackground}
                      onClick={handleSendCurrentAndNext}
                      className="px-6 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition hover:scale-105 disabled:opacity-50"
                    >
                      {isSendingBackground ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <MessageSquare className="w-4 h-4" />
                      )}
                      <span>
                        {isSendingBackground
                          ? 'جاري الإرسال الصامت...'
                          : waConnected
                          ? 'إرسال صامت بالخلفية والتالي ➔'
                          : 'إرسال عبر الواتساب والتالي ➔'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};
