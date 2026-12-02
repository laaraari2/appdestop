import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GraduationCap, Languages, Pencil, Settings, Sparkles } from 'lucide-react';
import { useLanguage } from './i18n/LanguageContext';
import type { Translations } from './i18n/translations';
import { PrintPreviewModal } from './components/PrintPreviewModal';
import { ProfessorIllustration } from './components/ProfessorIllustration';
import { ToastBanner, type ToastMessage } from './components/Toast';
import {
  EntryPermissionModule,
  FileRequestsModule,
  FileTransfersModule,
} from './components/modules/AdminFilesModals';
import {
  ConductScoreModule,
} from './components/modules/GradesModals';
import { BehaviorRegisterModal } from './components/modules/BehaviorRegisterModal';
import { MassarImportModal } from './components/modules/MassarImportModal';
import {
  AbsenceSheetModule,
  AnnualCalendarModule,
  HomeworkTrackingModule,
} from './components/modules/SheetsAndCalendarModals';
import { AbsenceStatsModule, StudentStatsModule } from './components/modules/StatsModals';
import {
  FileSortingModule,
  MassarCodesPrintModule,
  StudentSearchModule,
} from './components/modules/StudentDirectoryModals';
import { EducationalClubsModule } from './components/modules/EducationalClubsModal';
import { SchoolCouncilsModule } from './components/modules/SchoolCouncilsModal';
import { SchoolProjectModule } from './components/modules/SchoolProjectModal';
import { StaffAbsenceModule } from './components/modules/StaffAbsenceModal';
import { StaffSearchModule } from './components/modules/StaffSearchModal';
import { PedagogicalTrackingModule } from './components/modules/PedagogicalTrackingModal';
import { SchoolActivitiesModule } from './components/modules/SchoolActivitiesModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  buildInitialMonthlyAbsenceStore,
  MonthlyAbsenceModule,
} from './components/modules/MonthlyAbsenceModal';
import { SettingsModule, type SchoolBackupBundle } from './components/modules/SettingsModal';
import { ActivationModal } from './components/ActivationModal';
import { DeveloperCertificateModal } from './components/DeveloperCertificateModal';
import { LoginScreen } from './components/LoginScreen';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_APP_SETTINGS_FR,
  DEFAULT_SCHOOL_INFO,
  DEFAULT_SCHOOL_INFO_FR,
  generateInitialStudents,
  INITIAL_APP_USERS,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_COUNCIL_MEETINGS,
  INITIAL_COUNCIL_MEMBERS,
  INITIAL_EDUCATIONAL_CLUBS,
  INITIAL_ENTRY_PERMISSIONS,
  INITIAL_FILE_REQUESTS,
  INITIAL_FILE_TRANSFERS,
  INITIAL_HOMEWORK_TRACKING,
  INITIAL_PEDAGOGICAL_TRACKING,
  INITIAL_SCHOOL_ACTIVITIES,
  INITIAL_SCHOOL_PROJECT,
  INITIAL_SCHOOL_PROJECT_FR,
  INITIAL_STAFF_ABSENCES,
  INITIAL_STAFF_MEMBERS,
} from './data/initialData';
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
  LicenseState,
  ModuleId,
  MonthlyAbsenceStore,
  SchoolActivity,
  SchoolInfo,
  SchoolProjectData,
  StaffAbsenceRecord,
  StaffCategory,
  StaffMember,
  Student,
  StudentBehaviorRecord,
  StudentPedagogicalTracking,
  ParentContactRecord,
} from './types/school';
import { ParentContactModal } from './components/modules/ParentContactModal';
import { FEATURES, CURRENT_TIER } from './config/buildConfig';
import { persistEncryptedVaultMirror } from './services/cryptoVault';
import { createUnactivatedLicenseState } from './services/licenseService';
import { STORAGE_KEYS, savePersistentItem } from './services/dataStorageService';
import { getArabicDates } from './utils/dateUtils';

export { STORAGE_KEYS };

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    return JSON.parse(raw) as T;
  } catch {
    return fallback();
  }
}

interface SidebarButton {
  id: ModuleId;
  labelKey: keyof Translations;
}

const RIGHT_SIDEBAR_BUTTONS: SidebarButton[] = [
  { id: 'student-search', labelKey: 'studentSearch' },
  { id: 'staff-search', labelKey: 'staffSearch' },
  { id: 'file-sorting', labelKey: 'fileSorting' },
  { id: 'student-stats', labelKey: 'studentStats' },
  { id: 'absence-stats', labelKey: 'absenceStats' },
  { id: 'file-requests', labelKey: 'fileRequests' },
  { id: 'file-transfers', labelKey: 'fileTransfers' },
  { id: 'staff-absence', labelKey: 'staffAbsence' },
  { id: 'conduct-score', labelKey: 'conductScore' },
  { id: 'massar-codes-print', labelKey: 'massarCodesPrint' },
];

const LEFT_SIDEBAR_BUTTONS: SidebarButton[] = [
  { id: 'annual-calendar', labelKey: 'annualCalendar' },
  { id: 'weekly-absence', labelKey: 'weeklyAbsence' },
  { id: 'midweek-absence', labelKey: 'midweekAbsence' },
  { id: 'monthly-absence', labelKey: 'monthlyAbsence' },
  ...(FEATURES.parentContact ? [{ id: 'parent-contact-log', labelKey: 'parentContactLog' }] : []),
  { id: 'entry-permission', labelKey: 'entryPermission' },
  { id: 'educational-clubs', labelKey: 'educationalClubs' },
  { id: 'school-councils', labelKey: 'schoolCouncils' },
  { id: 'school-project', labelKey: 'schoolProject' },
  { id: 'homework-tracking', labelKey: 'homeworkTracking' },
];

export default function App() {
  const { language, dir, toggleLanguage, t } = useLanguage();
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo>(() =>
    loadFromStorage(STORAGE_KEYS.schoolInfo, () =>
      language === 'fr' ? DEFAULT_SCHOOL_INFO_FR : DEFAULT_SCHOOL_INFO
    )
  );
  const [appSettings, setAppSettings] = useState<AppSettings>(() =>
    loadFromStorage(STORAGE_KEYS.appSettings, () =>
      language === 'fr' ? DEFAULT_APP_SETTINGS_FR : DEFAULT_APP_SETTINGS
    )
  );
  const [students, setStudents] = useState<Student[]>(() =>
    loadFromStorage(STORAGE_KEYS.students, () => [])
  );
  const [fileRequests, setFileRequests] = useState<FileRequest[]>(() =>
    loadFromStorage(STORAGE_KEYS.requests, () => [])
  );
  const [fileTransfers, setFileTransfers] = useState<FileTransfer[]>(() =>
    loadFromStorage(STORAGE_KEYS.transfers, () => [])
  );
  const [entryPermissions, setEntryPermissions] = useState<EntryPermission[]>(() =>
    loadFromStorage(STORAGE_KEYS.permissions, () => [])
  );
  const [homeworkTracking, setHomeworkTracking] = useState<HomeworkTrackingItem[]>(() =>
    loadFromStorage(STORAGE_KEYS.homework, () => [])
  );
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() =>
    loadFromStorage(STORAGE_KEYS.calendar, () => [])
  );
  const [educationalClubs, setEducationalClubs] = useState<EducationalClub[]>(() =>
    loadFromStorage(STORAGE_KEYS.clubs, () => [])
  );
  const [councilMembers, setCouncilMembers] = useState<CouncilMember[]>(() =>
    loadFromStorage(STORAGE_KEYS.councilMembers, () => [])
  );
  const [councilMeetings, setCouncilMeetings] = useState<CouncilMeeting[]>(() =>
    loadFromStorage(STORAGE_KEYS.councilMeetings, () => [])
  );
  const [schoolProject, setSchoolProject] = useState<SchoolProjectData>(() =>
    loadFromStorage(STORAGE_KEYS.schoolProject, () =>
      language === 'fr' ? INITIAL_SCHOOL_PROJECT_FR : INITIAL_SCHOOL_PROJECT
    )
  );
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(() =>
    loadFromStorage(STORAGE_KEYS.staffMembers, () => [])
  );
  const [staffAbsences, setStaffAbsences] = useState<StaffAbsenceRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.staffAbsences, () => [])
  );
  const [monthlyAbsence, setMonthlyAbsence] = useState<MonthlyAbsenceStore>(() =>
    loadFromStorage(STORAGE_KEYS.monthlyAbsence, () => ({}))
  );
  const [behaviorRecords, setBehaviorRecords] = useState<StudentBehaviorRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.behaviorRecords, () => [])
  );
  const [pedagogicalTrackings, setPedagogicalTrackings] = useState<StudentPedagogicalTracking[]>(() =>
    loadFromStorage(STORAGE_KEYS.pedagogicalTracking, () => INITIAL_PEDAGOGICAL_TRACKING)
  );
  const [schoolActivities, setSchoolActivities] = useState<SchoolActivity[]>(() =>
    loadFromStorage(STORAGE_KEYS.schoolActivities, () => INITIAL_SCHOOL_ACTIVITIES)
  );
  const [quickBehaviorStudent, setQuickBehaviorStudent] = useState<Student | null>(null);
  const [appUsers, setAppUsers] = useState<AppUser[]>(() =>
    loadFromStorage(STORAGE_KEYS.appUsers, () => INITIAL_APP_USERS)
  );
  const [currentUserId, setCurrentUserId] = useState<string>(() =>
    loadFromStorage(STORAGE_KEYS.currentUserId, () => INITIAL_APP_USERS[0].id)
  );
  const [parentContactLogs, setParentContactLogs] = useState<ParentContactRecord[]>(() =>
    loadFromStorage(STORAGE_KEYS.parentContactLogs, () => [])
  );
  const [parentContactModal, setParentContactModal] = useState<{
    isOpen: boolean;
    studentId?: string;
    className?: string;
    dateStr?: string;
    period?: 'AM' | 'PM' | 'FULL_DAY';
  }>({ isOpen: false });
  const [licenseState, setLicenseState] = useState<LicenseState>(() =>
    createUnactivatedLicenseState()
  );

  const currentUser = useMemo(
    () => appUsers.find((u) => u.id === currentUserId) ?? appUsers[0],
    [appUsers, currentUserId]
  );

  // Filter students based on current user's role and assignedClasses
  const filteredStudentsForUser = useMemo(() => {
    if (!currentUser || currentUser.role === 'مدير المؤسسة') {
      return students;
    }
    if (currentUser.role === 'الحارس العام' && currentUser.assignedClasses && currentUser.assignedClasses.length > 0) {
      return students.filter((s) => currentUser.assignedClasses!.includes(s.className));
    }
    return students;
  }, [students, currentUser]);

  const [isLoggedIn, setIsLoggedIn] = useState(false);

  // Filter sidebar buttons strictly by user role
  const filteredRightButtons = useMemo(() => {
    if (currentUser?.role === 'الحارس العام') {
      return RIGHT_SIDEBAR_BUTTONS.filter((btn) =>
        ['student-search', 'file-sorting', 'student-stats', 'absence-stats', 'conduct-score', 'massar-codes-print'].includes(btn.id)
      );
    }
    return RIGHT_SIDEBAR_BUTTONS;
  }, [currentUser]);

  const filteredLeftButtons = useMemo(() => {
    if (currentUser?.role === 'الحارس العام') {
      return LEFT_SIDEBAR_BUTTONS.filter((btn) =>
        ['weekly-absence', 'midweek-absence', 'monthly-absence', 'parent-contact-log', 'entry-permission', 'annual-calendar'].includes(btn.id)
      );
    }
    return LEFT_SIDEBAR_BUTTONS;
  }, [currentUser]);

  const [activeModule, setActiveModule] = useState<ModuleId | null>(null);
  const [showActivationModal, setShowActivationModal] = useState(false);
  const [showSecretCert, setShowSecretCert] = useState(false);
  const [titleClickCount, setTitleClickCount] = useState(0);
  const [editingField, setEditingField] = useState<keyof SchoolInfo | null>(null);
  const [quickEntryStudent, setQuickEntryStudent] = useState<Student | null>(null);
  const [quickRequestStudent, setQuickRequestStudent] = useState<Student | null>(null);
  const [quickTransferStudent, setQuickTransferStudent] = useState<Student | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((text: string, variant: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, variant });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3000);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Secret Easter Egg trigger: Ctrl + Shift + F12 OR Ctrl + Alt + M
      if (
        (e.ctrlKey && e.shiftKey && e.key === 'F12') ||
        (e.ctrlKey && e.altKey && (e.key === 'm' || e.key === 'M' || e.key === 'ة'))
      ) {
        e.preventDefault();
        setShowSecretCert((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleTitleClick = () => {
    setTitleClickCount((prev) => {
      const next = prev + 1;
      if (next >= 5) {
        setShowSecretCert(true);
        return 0;
      }
      return next;
    });
    setTimeout(() => setTitleClickCount(0), 3000);
  };

  useEffect(() => {
    const handleToastEvent = (e: Event) => {
      const detail = (e as CustomEvent<{ text: string; variant?: 'success' | 'info' }>).detail;
      if (detail?.text) {
        notify(detail.text, detail.variant ?? 'info');
      }
    };
    window.addEventListener('app:toast', handleToastEvent);
    return () => {
      window.removeEventListener('app:toast', handleToastEvent);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, [notify]);

  useEffect(() => {
    savePersistentItem(STORAGE_KEYS.schoolInfo, schoolInfo);
    savePersistentItem(STORAGE_KEYS.appSettings, appSettings);
  }, [schoolInfo, appSettings]);

  useEffect(() => {
    savePersistentItem(STORAGE_KEYS.students, students);
  }, [students]);

  useEffect(() => {
    savePersistentItem(STORAGE_KEYS.requests, fileRequests);
    savePersistentItem(STORAGE_KEYS.transfers, fileTransfers);
    savePersistentItem(STORAGE_KEYS.permissions, entryPermissions);
    savePersistentItem(STORAGE_KEYS.homework, homeworkTracking);
    savePersistentItem(STORAGE_KEYS.calendar, calendarEvents);
    savePersistentItem(STORAGE_KEYS.clubs, educationalClubs);
    savePersistentItem(STORAGE_KEYS.councilMembers, councilMembers);
    savePersistentItem(STORAGE_KEYS.councilMeetings, councilMeetings);
    savePersistentItem(STORAGE_KEYS.schoolProject, schoolProject);
    savePersistentItem(STORAGE_KEYS.staffMembers, staffMembers);
    savePersistentItem(STORAGE_KEYS.staffAbsences, staffAbsences);
    savePersistentItem(STORAGE_KEYS.monthlyAbsence, monthlyAbsence);
    savePersistentItem(STORAGE_KEYS.behaviorRecords, behaviorRecords);
    savePersistentItem(STORAGE_KEYS.pedagogicalTracking, pedagogicalTrackings);
    savePersistentItem(STORAGE_KEYS.schoolActivities, schoolActivities);
    savePersistentItem(STORAGE_KEYS.appUsers, appUsers);
    savePersistentItem(STORAGE_KEYS.currentUserId, currentUserId);
    savePersistentItem(STORAGE_KEYS.parentContactLogs, parentContactLogs);
  }, [
    fileRequests,
    fileTransfers,
    entryPermissions,
    homeworkTracking,
    calendarEvents,
    educationalClubs,
    councilMembers,
    councilMeetings,
    schoolProject,
    staffMembers,
    staffAbsences,
    monthlyAbsence,
    behaviorRecords,
    pedagogicalTrackings,
    schoolActivities,
    appUsers,
    currentUserId,
    parentContactLogs,
  ]);

  useEffect(() => {
    let active = true;
    const desktop = window.mouainDesktop;
    if (!desktop?.getLicenseStatus) {
      setLicenseState((current) => ({
        ...current,
        status: 'unconfigured',
        message: 'التفعيل بملفات الترخيص متاح في نسخة Windows المكتبية فقط.',
      }));
      return () => {
        active = false;
      };
    }
    const refreshLicenseStatus = () => {
      void desktop
        .getLicenseStatus()
        .then((state) => {
          if (active) setLicenseState(state);
        })
        .catch((error: unknown) => {
          if (active) {
            setLicenseState((current) => ({
              ...current,
              status: 'unavailable',
              message: error instanceof Error ? error.message : String(error),
            }));
          }
        });
    };
    refreshLicenseStatus();
    const timer = window.setInterval(refreshLicenseStatus, 60_000);
    window.addEventListener('focus', refreshLicenseStatus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refreshLicenseStatus);
    };
  }, []);

  // Real-time synchronization: listen for LAN store updates (from phone or other PC)
  useEffect(() => {
    const handleUpdateData = (storeData: Record<string, unknown>) => {
      if (!storeData || typeof storeData !== 'object') return;
      
      if (storeData[STORAGE_KEYS.students]) {
        try {
          const val = typeof storeData[STORAGE_KEYS.students] === 'string'
            ? JSON.parse(storeData[STORAGE_KEYS.students] as string)
            : storeData[STORAGE_KEYS.students];
          if (Array.isArray(val)) setStudents(val);
        } catch {}
      }
      if (storeData[STORAGE_KEYS.monthlyAbsence]) {
        try {
          const val = typeof storeData[STORAGE_KEYS.monthlyAbsence] === 'string'
            ? JSON.parse(storeData[STORAGE_KEYS.monthlyAbsence] as string)
            : storeData[STORAGE_KEYS.monthlyAbsence];
          if (val && typeof val === 'object') setMonthlyAbsence(val as any);
        } catch {}
      }
      if (storeData[STORAGE_KEYS.behaviorRecords]) {
        try {
          const val = typeof storeData[STORAGE_KEYS.behaviorRecords] === 'string'
            ? JSON.parse(storeData[STORAGE_KEYS.behaviorRecords] as string)
            : storeData[STORAGE_KEYS.behaviorRecords];
          if (Array.isArray(val)) setBehaviorRecords(val);
        } catch {}
      }
      if (storeData[STORAGE_KEYS.permissions]) {
        try {
          const val = typeof storeData[STORAGE_KEYS.permissions] === 'string'
            ? JSON.parse(storeData[STORAGE_KEYS.permissions] as string)
            : storeData[STORAGE_KEYS.permissions];
          if (Array.isArray(val)) setEntryPermissions(val);
        } catch {}
      }
      if (storeData[STORAGE_KEYS.parentContactLogs]) {
        try {
          const val = typeof storeData[STORAGE_KEYS.parentContactLogs] === 'string'
            ? JSON.parse(storeData[STORAGE_KEYS.parentContactLogs] as string)
            : storeData[STORAGE_KEYS.parentContactLogs];
          if (Array.isArray(val)) setParentContactLogs(val);
        } catch {}
      }
    };

    // 1. Electron Server Mode: listen to IPC pushed by main process
    let unbindIpc: (() => void) | undefined;
    if (window.mouainDesktop?.onLanStoreUpdated) {
      unbindIpc = window.mouainDesktop.onLanStoreUpdated((data) => {
        if (data.store) {
          handleUpdateData(data.store);
        } else if (data.key && data.value !== undefined) {
          handleUpdateData({ [data.key]: data.value });
        }
      });
    }

    // 2. LAN Polling fallback: periodically sync store when in browser or client mode
    const pollInterval = window.setInterval(async () => {
      // If running on phone/browser or in LAN mode
      if (!window.mouainDesktop?.isElectron) {
        try {
          const res = await fetch('/api/store');
          if (res.ok) {
            const serverStore = await res.json();
            handleUpdateData(serverStore);
          }
        } catch {}
      }
    }, 4000);

    return () => {
      if (unbindIpc) unbindIpc();
      window.clearInterval(pollInterval);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void persistEncryptedVaultMirror({
        schoolInfo,
        appSettings,
        students,
        staffMembers,
        staffAbsences,
        schoolProject,
      });
    }, 500);
    return () => window.clearTimeout(timer);
  }, [schoolInfo, appSettings, students, staffMembers, staffAbsences, schoolProject]);

  const classList = useMemo(
    () => Array.from(new Set(students.map((s) => s.className))),
    [students]
  );

  const { hijriText, gregorianText } = useMemo(() => getArabicDates(new Date()), []);

  const handleUpdateStudent = (updated: Student) => {
    setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleSyncWeeklyAbsenceToMonthly = (
    monthKey: string,
    studentId: string,
    dayPadded: string,
    period: 'AM' | 'PM',
    markOrBool: boolean | 'u' | 'j' | 'l' | ''
  ) => {
    const nextMark: '' | 'u' | 'j' | 'l' =
      typeof markOrBool === 'boolean' ? (markOrBool ? 'u' : '') : markOrBool;

    const markKey = `${dayPadded}-${period}`;
    const prevMark: '' | 'u' | 'j' | 'l' =
      (monthlyAbsence[monthKey]?.entries?.[studentId]?.dailyMarks?.[markKey] as
        | ''
        | 'u'
        | 'j'
        | 'l'
        | undefined) ?? '';

    setMonthlyAbsence((prev) => {
      const monthData = prev[monthKey] ?? {
        workingHalfDays: 48,
        entries: {},
      };
      const curEntry = monthData.entries[studentId] ?? {
        unjustifiedHalves: 0,
        justifiedHalves: 0,
        lateCount: 0,
        dailyMarks: {},
      };
      const marks = { ...(curEntry.dailyMarks ?? {}) };

      if (nextMark) {
        marks[markKey] = nextMark;
      } else {
        delete marks[markKey];
      }

      let uCount = 0;
      let jCount = 0;
      let lCount = 0;
      for (const v of Object.values(marks)) {
        if (v === 'u') uCount++;
        else if (v === 'j') jCount++;
        else if (v === 'l') lCount++;
      }

      return {
        ...prev,
        [monthKey]: {
          ...monthData,
          entries: {
            ...monthData.entries,
            [studentId]: {
              unjustifiedHalves: uCount,
              justifiedHalves: jCount,
              lateCount: lCount,
              dailyMarks: marks,
            },
          },
        },
      };
    });

    // Update student's justified/unjustifiedHours and delaysCount based on delta
    if (prevMark !== nextMark) {
      setStudents((prev) =>
        prev.map((s) => {
          if (s.id !== studentId) return s;
          let uHours = s.unjustifiedHours;
          let jHours = s.justifiedHours;
          let delays = s.delaysCount ?? 0;

          if (prevMark === 'u') uHours = Math.max(0, uHours - 2);
          else if (prevMark === 'j') jHours = Math.max(0, jHours - 2);
          else if (prevMark === 'l') delays = Math.max(0, delays - 1);

          if (nextMark === 'u') uHours += 2;
          else if (nextMark === 'j') jHours += 2;
          else if (nextMark === 'l') delays += 1;

          return {
            ...s,
            unjustifiedHours: uHours,
            justifiedHours: jHours,
            delaysCount: delays,
          };
        })
      );
    }
  };

  const handleSaveParentContactLog = (record: ParentContactRecord) => {
    setParentContactLogs((prev) => {
      const idx = prev.findIndex((r) => r.id === record.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = record;
        return copy;
      }
      return [record, ...prev];
    });
  };

  const handleDeleteParentContactLog = (id: string) => {
    setParentContactLogs((prev) => prev.filter((r) => r.id !== id));
    notify('تم حذف سجل الاتصال.', 'info');
  };

  const handleAutoJustifyAbsence = (
    studentId: string,
    dateStr: string,
    period: 'AM' | 'PM' | 'FULL_DAY'
  ) => {
    const parts = dateStr.split('-');
    if (parts.length < 3) return;
    const monthKey = `${parts[0]}-${parts[1]}`;
    const dayPadded = parts[2].padStart(2, '0');

    if (period === 'FULL_DAY') {
      handleSyncWeeklyAbsenceToMonthly(monthKey, studentId, dayPadded, 'AM', 'j');
      handleSyncWeeklyAbsenceToMonthly(monthKey, studentId, dayPadded, 'PM', 'j');
    } else {
      handleSyncWeeklyAbsenceToMonthly(monthKey, studentId, dayPadded, period, 'j');
    }
    notify('تم تبرير غياب التلميذ تلقائياً في السجل بناءً على استجابة وتصريح ولي الأمر.', 'success');
  };

  const handleUpdateStudentPhone = (
    studentId: string,
    phone: string,
    guardianName?: string
  ) => {
    setStudents((prev) =>
      prev.map((s) => {
        if (s.id !== studentId) return s;
        return {
          ...s,
          guardianPhone: phone,
          ...(guardianName ? { guardianName } : {}),
        };
      })
    );
    notify('تم حفظ بيانات ولي الأمر بنجاح.');
  };

  const handleImportStudents = (
    newStudents: Student[],
    mode: 'replace' | 'append' | 'merge'
  ) => {
    if (mode === 'replace') {
      setStudents(newStudents);
      notify(`تم استيراد ${newStudents.length} تلميذ(ة) من لوائح مسار بنجاح`);
      return;
    }
    if (mode === 'append') {
      setStudents((prev) => [...prev, ...newStudents]);
      notify(`تمت إضافة ${newStudents.length} تلميذ(ة) إلى القاعدة الحالية`);
      return;
    }
    // Smart Merge by massarCode: keeps existing attendance, conduct score, and file records
    setStudents((prev) => {
      const byCode = new Map(prev.map((s) => [s.massarCode.trim().toUpperCase(), s]));
      let updatedCount = 0;
      let addedCount = 0;
      for (const incoming of newStudents) {
        const key = incoming.massarCode.trim().toUpperCase();
        const existing = byCode.get(key);
        if (existing) {
          byCode.set(key, {
            ...existing,
            lastName: incoming.lastName,
            firstName: incoming.firstName,
            className: incoming.className,
            level: incoming.level,
            birthDate: incoming.birthDate,
            gender: incoming.gender,
            guardianName: incoming.guardianName || existing.guardianName,
            guardianPhone: incoming.guardianPhone || existing.guardianPhone,
          });
          updatedCount++;
        } else {
          byCode.set(key, incoming);
          addedCount++;
        }
      }
      notify(`تم الدمج الذكي بنجاح: تحديث ${updatedCount} تلميذاً وإضافة ${addedCount} تلميذاً جديداً`);
      return Array.from(byCode.values());
    });
  };

  const handleImportStaff = (
    members: StaffMember[],
    mode: 'merge' | 'replace' | 'replace-category',
    targetCategory?: StaffCategory
  ) => {
    if (mode === 'replace') {
      setStaffMembers(members);
      return;
    }
    if (mode === 'replace-category' && targetCategory) {
      setStaffMembers((prev) => [
        ...prev.filter((m) => m.category !== targetCategory),
        ...members,
      ]);
      return;
    }
    setStaffMembers((prev) => {
      const next = [...prev];
      for (const inc of members) {
        const idx = next.findIndex(
          (m) =>
            (inc.cin && m.cin && m.cin.toUpperCase() === inc.cin.toUpperCase()) ||
            (inc.ppr &&
              !inc.ppr.startsWith('PRV-') &&
              m.ppr &&
              m.ppr.toUpperCase() === inc.ppr.toUpperCase()) ||
            m.fullName.trim() === inc.fullName.trim()
        );
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            ...inc,
            id: next[idx].id,
            photo: inc.photo || next[idx].photo,
          };
        } else {
          next.push(inc);
        }
      }
      return next;
    });
  };

  const handleResetDefault = () => {
    setStudents(generateInitialStudents());
    setSchoolInfo(DEFAULT_SCHOOL_INFO);
    notify('تمت استعادة البيانات الافتراضية للمؤسسة والتلاميذ', 'info');
  };

  const handleFactoryResetAll = () => {
    setSchoolInfo(DEFAULT_SCHOOL_INFO);
    setAppSettings(DEFAULT_APP_SETTINGS);
    setStudents(generateInitialStudents());
    setFileRequests(INITIAL_FILE_REQUESTS);
    setFileTransfers(INITIAL_FILE_TRANSFERS);
    setEntryPermissions(INITIAL_ENTRY_PERMISSIONS);
    setHomeworkTracking(INITIAL_HOMEWORK_TRACKING);
    setCalendarEvents(INITIAL_CALENDAR_EVENTS);
    setEducationalClubs(INITIAL_EDUCATIONAL_CLUBS);
    setCouncilMembers(INITIAL_COUNCIL_MEMBERS);
    setCouncilMeetings(INITIAL_COUNCIL_MEETINGS);
    setSchoolProject(INITIAL_SCHOOL_PROJECT);
    setPedagogicalTrackings(INITIAL_PEDAGOGICAL_TRACKING);
    setSchoolActivities(INITIAL_SCHOOL_ACTIVITIES);
    setStaffMembers(INITIAL_STAFF_MEMBERS);
    setStaffAbsences(INITIAL_STAFF_ABSENCES);
    setMonthlyAbsence({});
    notify('تمت استعادة البيانات التجريبية الافتراضية', 'info');
  };

  const handleClearAllData = () => {
    setStudents([]);
    setStaffMembers([]);
    setStaffAbsences([]);
    setFileRequests([]);
    setFileTransfers([]);
    setEntryPermissions([]);
    setHomeworkTracking([]);
    setEducationalClubs([]);
    setCouncilMeetings([]);
    setPedagogicalTrackings([]);
    setSchoolActivities([]);
    setMonthlyAbsence({});
    setSchoolInfo((prev) => ({
      ...prev,
      institution: '',
      directorName: '',
      supervisorName: '',
      city: '',
      founderName: '',
      authorizationNumber: '',
    }));
    notify('تم تفريغ كافة البيانات بنجاح (قاعدة بيانات بيضاء خالية)', 'success');
  };

  const handleRestoreBackup = (bundle: Partial<SchoolBackupBundle>) => {
    if (bundle.schoolInfo) setSchoolInfo(bundle.schoolInfo);
    if (bundle.appSettings) setAppSettings(bundle.appSettings);
    if (bundle.students) setStudents(bundle.students);
    if (bundle.staffMembers) setStaffMembers(bundle.staffMembers);
    if (bundle.staffAbsences) setStaffAbsences(bundle.staffAbsences);
    if (bundle.monthlyAbsence) setMonthlyAbsence(bundle.monthlyAbsence);
    if (bundle.calendarEvents) setCalendarEvents(bundle.calendarEvents);
    if (bundle.educationalClubs) setEducationalClubs(bundle.educationalClubs);
    if (bundle.councilMembers) setCouncilMembers(bundle.councilMembers);
    if (bundle.councilMeetings) setCouncilMeetings(bundle.councilMeetings);
    if (bundle.schoolProject) setSchoolProject(bundle.schoolProject);
    if (bundle.fileRequests) setFileRequests(bundle.fileRequests);
    if (bundle.fileTransfers) setFileTransfers(bundle.fileTransfers);
    if (bundle.entryPermissions) setEntryPermissions(bundle.entryPermissions);
    if (bundle.homeworkTracking) setHomeworkTracking(bundle.homeworkTracking);
  };

  type EditableInfoField = 'academy' | 'directorate' | 'institution' | 'academicYear';
  const infoRows: Array<{ labelKey: keyof Translations; field: EditableInfoField }> = [
    { labelKey: 'academy', field: 'academy' },
    { labelKey: 'directorate', field: 'directorate' },
    { labelKey: 'institution', field: 'institution' },
    { labelKey: 'academicYear', field: 'academicYear' },
  ];
  const licenseAllowsChanges =
    licenseState.status === 'active' ||
    licenseState.status === 'legacy_grace' ||
    licenseState.status === 'trial';

  const isLicenseLocked =
    Boolean(window.mouainDesktop) &&
    (licenseState.status === 'unactivated' ||
      licenseState.status === 'expired' ||
      licenseState.status === 'device_mismatch' ||
      licenseState.status === 'clock_tampered' ||
      licenseState.status === 'invalid');

  if (!isLoggedIn) {
    return (
      <LoginScreen
        users={appUsers}
        schoolInfo={schoolInfo}
        onLogin={(user) => {
          setCurrentUserId(user.id);
          setIsLoggedIn(true);
        }}
        isFr={language === 'fr'}
      />
    );
  }

  return (
    <div
      dir={dir}
      className="min-h-screen w-full flex flex-col lg:flex-row bg-[#d4d0c8] p-0.5 sm:p-1 gap-0.5"
    >
      {/* RIGHT SIDEBAR */}
      <aside className="no-print order-2 lg:order-1 lg:w-[235px] xl:w-[270px] shrink-0 sidebar-terracotta-pattern border-2 border-[#333] p-1.5 sm:p-2 flex flex-col justify-between gap-1 sm:gap-1.5 overflow-hidden">
        {filteredRightButtons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setActiveModule(btn.id)}
            className={`classic-bevel-btn w-full min-h-[38px] max-h-[50px] lg:flex-1 px-2 py-1 text-center font-extrabold leading-tight cursor-pointer flex items-center justify-center whitespace-normal break-words text-balance ${
              language === 'fr' ? 'text-xs xl:text-sm' : 'text-xs sm:text-sm xl:text-base'
            }`}
          >
            <span>{t(btn.labelKey)}</span>
          </button>
        ))}
      </aside>

      {/* CENTER GOLDEN PANEL */}
      <main className="no-print order-1 lg:order-2 flex-1 center-gold-pattern border-2 border-[#333] flex flex-col justify-between px-2 sm:px-3 py-2 min-w-0">
        {/* Center Golden Header */}
        <header className="relative py-1 px-1 sm:px-2 flex items-center justify-between gap-2 border-b border-amber-300/60 pb-1.5">
          {/* Action buttons (Language Switcher & Settings) */}
          <div className="flex items-center gap-1.5 shrink-0 z-10">
            <button
              type="button"
              onClick={toggleLanguage}
              title={language === 'ar' ? 'Passer en Version Française' : 'التحويل إلى النسخة العربية'}
              className="classic-bevel-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer border-2 border-[#0070c0] shadow-sm hover:bg-blue-50"
            >
              <Languages className="w-3.5 h-3.5 text-[#0070c0]" />
              <span className="font-extrabold text-slate-900">
                {language === 'ar' ? 'Version FR' : 'النسخة العربية'}
              </span>
            </button>
            {currentUser?.role === 'مدير المؤسسة' && (
              <button
                type="button"
                onClick={() => setActiveModule('settings')}
                title={t('settings')}
                className="classic-bevel-btn inline-flex items-center gap-1 px-2.5 py-1 text-xs font-extrabold cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#0070c0]" />
                <span>{t('settings')}</span>
              </button>
            )}
          </div>

          {/* Central Title & Edition Badge */}
          <div className="flex-1 flex flex-wrap items-center justify-center gap-2 text-center min-w-0">
            <h1
              onClick={handleTitleClick}
              className="text-[#e11d1d] font-extrabold text-xl sm:text-2xl xl:text-3xl tracking-tight drop-shadow-[0_1px_0_rgba(255,255,255,0.4)] select-none cursor-pointer"
            >
              {t('appTitle')}
            </h1>
            <span
              className={`inline-block align-middle text-[11px] sm:text-xs font-bold px-2.5 py-0.5 rounded-full border shadow-xs shrink-0 ${
                CURRENT_TIER === 'pro'
                  ? 'bg-amber-100 text-amber-950 border-amber-400 font-extrabold'
                  : 'bg-slate-100 text-slate-700 border-slate-300 font-semibold'
              }`}
            >
              {CURRENT_TIER === 'pro'
                ? (language === 'fr' ? 'Édition Complète (Pro)' : 'النسخة الشاملة')
                : (language === 'fr' ? 'Édition Standard' : 'النسخة الأساسية')}
            </span>

            {currentUser && (
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-900 border border-blue-300 shadow-xs">
                  <span>👤</span>
                  <span>{currentUser.fullName}</span>
                  <span className="text-[10px] text-blue-700 font-extrabold">
                    ({currentUser.role === 'الحارس العام' && currentUser.assignedClasses && currentUser.assignedClasses.length > 0
                      ? `${currentUser.assignedClasses.length} أقسام`
                      : currentUser.role})
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsLoggedIn(false)}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-900 border border-red-300 hover:bg-red-200 cursor-pointer transition shadow-xs"
                  title={language === 'fr' ? 'Déconnexion / Verrouiller' : 'تسجيل الخروج / قفل الجلسة'}
                >
                  <span>🔒</span>
                  <span>{language === 'fr' ? 'Déconnexion' : 'خروج'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Symmetrical placeholder to keep title centered on wide screens */}
          <div className="w-[180px] hidden md:block shrink-0 pointer-events-none" aria-hidden="true" />
        </header>

        {!licenseAllowsChanges && (
          <section
            role="alert"
            className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950"
          >
            <span>
              {licenseState.status === 'expired'
                ? t('licenseExpiredBanner')
                : licenseState.message || t('licenseInactiveBanner')}
            </span>
            <button
              type="button"
              onClick={() => setActiveModule('settings')}
              className="rounded border border-amber-700 bg-white px-2.5 py-1 text-[11px] font-extrabold text-amber-900 cursor-pointer"
            >
              {t('manageLicense')}
            </button>
          </section>
        )}

        {/* Institution Info 2-Column Grid */}
        <section aria-label="بيانات المؤسسة" className="w-full">
          <table className="w-full border-collapse border border-[#222]">
            <tbody>
              {infoRows.map((row) => {
                const isEditing = editingField === row.field;
                return (
                  <tr key={row.field} className="border-b border-[#222]">
                    <td className="w-[38%] sm:w-[35%] border-l border-[#222] py-1 sm:py-1.5 px-2 text-center font-bold text-base sm:text-lg text-[#0070c0]">
                      {t(row.labelKey)}
                    </td>
                    <td
                      onClick={() => setEditingField(row.field)}
                      title={t('clickToEdit')}
                      className="group relative py-1 sm:py-1.5 px-2 text-center font-extrabold text-base sm:text-lg text-[#9c1c1c] cursor-pointer hover:bg-amber-300/40 transition-colors"
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          autoFocus
                          value={schoolInfo[row.field]}
                          onChange={(e) =>
                            setSchoolInfo((prev) => ({ ...prev, [row.field]: e.target.value }))
                          }
                          onBlur={() => {
                            setEditingField(null);
                            notify(t('schoolInfoUpdated'));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === 'Escape') {
                              setEditingField(null);
                              if (e.key === 'Enter') notify(t('schoolInfoUpdated'));
                            }
                          }}
                          className="w-full max-w-md text-center bg-white/90 text-[#9c1c1c] border border-[#0070c0] rounded px-2 py-0.5 text-base font-extrabold focus:outline-none"
                        />
                      ) : (
                        <span className="inline-flex items-center justify-center gap-1.5 tabular-nums">
                          <span>{schoolInfo[row.field]}</span>
                          <Pencil className="w-3.5 h-3.5 text-[#0070c0] opacity-0 group-hover:opacity-80 transition-opacity" />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Date Row */}
          <div className="mt-1.5 flex flex-wrap sm:flex-nowrap items-center gap-2">
            <div className="w-[22%] sm:w-[18%] text-center font-bold text-base sm:text-lg text-[#0070c0] shrink-0">
              {t('today')}
            </div>
            <div className="flex-1 border-2 border-[#2f4f1f] bg-[#f6c506]/90 px-3 py-1 text-center font-bold text-sm sm:text-base xl:text-lg flex flex-wrap items-center justify-center gap-2 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.35)]">
              {language === 'ar' && appSettings.showHijriDate && (
                <>
                  <span className="text-[#111] tabular-nums">{hijriText}</span>
                  <span className="text-[#e11d1d] font-extrabold">/</span>
                </>
              )}
              <span className="text-[#004a99] tabular-nums">
                {language === 'fr'
                  ? new Date().toLocaleDateString('fr-FR', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })
                  : gregorianText}
              </span>
            </div>
          </div>
        </section>

        {/* Center Action Hero: Professor Illustration (right in RTL) + Oval Massar Import Button (left in RTL) */}
        <section className="flex-1 flex flex-col-reverse md:flex-row items-center justify-around gap-4 py-3 sm:py-4">
          {/* In RTL: First DOM item renders on RIGHT, Second DOM item renders on LEFT */}
          <div className="shrink-0 flex items-center justify-center">
            <ProfessorIllustration
              onSelectModule={setActiveModule}
              className="w-[210px] sm:w-[235px] xl:w-[260px] h-auto drop-shadow-sm"
            />
          </div>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => setActiveModule('massar-import')}
              className="massar-oval-btn w-[250px] sm:w-[300px] xl:w-[330px] h-[145px] sm:h-[168px] xl:h-[180px] flex flex-col items-center justify-center text-center px-6 cursor-pointer"
            >
              <span className="text-[#0070c0] font-extrabold text-xl sm:text-2xl xl:text-[1.75rem] leading-snug">
                {t('massarImportTitle1')}
              </span>
              <span className="text-[#0070c0] font-extrabold text-xl sm:text-2xl xl:text-[1.75rem] leading-snug mt-1">
                {t('massarImportTitle2')}
              </span>
            </button>
          </div>
        </section>

        {/* Quick Access Dual Bar for Educational Tracking & School Activities (Director Only) */}
        {currentUser?.role === 'مدير المؤسسة' && (
          <section className="w-full my-1.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveModule('pedagogical-tracking')}
              className="flex items-center justify-between p-2.5 bg-gradient-to-r from-blue-900 to-indigo-800 hover:from-blue-800 hover:to-indigo-700 text-white rounded-lg border-2 border-blue-950 shadow-md cursor-pointer transition-transform hover:scale-[1.01]"
            >
              <div className="flex items-center gap-2.5 text-right">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base leading-tight">
                    {language === 'fr' ? "Suivi pédagogique de l'élève" : 'التتبع التربوي للتلميذ'}
                  </div>
                  <div className="text-[11px] text-blue-200">
                    {language === 'fr' ? 'Éval. diagnostique · Contrôle continu · Soutien' : 'التقويم التشخيصي · المراقبة المستمرة · حصص الدعم'}
                  </div>
                </div>
              </div>
              <span className="text-xs bg-amber-400 text-slate-900 font-extrabold px-2.5 py-1 rounded shadow-sm shrink-0">
                {language === 'fr' ? 'Ouvrir' : 'فتح الصفحة'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveModule('school-activities')}
              className="flex items-center justify-between p-2.5 bg-gradient-to-r from-emerald-900 to-teal-800 hover:from-emerald-800 hover:to-teal-700 text-white rounded-lg border-2 border-emerald-950 shadow-md cursor-pointer transition-transform hover:scale-[1.01]"
            >
              <div className="flex items-center gap-2.5 text-right">
                <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <div className="font-extrabold text-sm sm:text-base leading-tight">
                    {language === 'fr' ? 'Activités éducatives & culturelles' : 'الأنشطة التربوية والثقافية'}
                  </div>
                  <div className="text-[11px] text-emerald-200">
                    {language === 'fr' ? 'Vie scolaire · Clubs · Événements' : 'سجل الحياة المدرسية · الأندية · التظاهرات'}
                  </div>
                </div>
              </div>
              <span className="text-xs bg-amber-400 text-slate-900 font-extrabold px-2.5 py-1 rounded shadow-sm shrink-0">
                {language === 'fr' ? 'Ouvrir' : 'فتح الصفحة'}
              </span>
            </button>
          </section>
        )}

        {/* Summary Counters Table (Dotted Borders) — Clickable shortcuts */}
        <section className="w-full mt-1">
          <table className="w-full border-collapse">
            <tbody>
              <tr
                onClick={() => setActiveModule('student-stats')}
                title={t('studentStats')}
                className="border-t border-b border-dashed border-[#222] cursor-pointer hover:bg-amber-300/35 transition-colors"
              >
                <td className="w-[62%] sm:w-[64%] border-l border-dashed border-[#222] py-2 px-3 text-center font-extrabold text-base sm:text-xl xl:text-2xl text-[#0070c0]">
                  {t('loadedClassesCount')}
                </td>
                <td className="py-2 px-3 text-center font-extrabold text-2xl sm:text-3xl text-[#9c1c1c] tabular-nums">
                  {classList.length}
                </td>
              </tr>
              <tr
                onClick={() => setActiveModule('student-search')}
                title={t('studentSearch')}
                className="border-b border-dashed border-[#222] cursor-pointer hover:bg-amber-300/35 transition-colors"
              >
                <td className="w-[62%] sm:w-[64%] border-l border-dashed border-[#222] py-2 px-3 text-center font-extrabold text-base sm:text-xl xl:text-2xl text-[#0070c0]">
                  {t('totalStudentsCount')}
                </td>
                <td className="py-2 px-3 text-center font-extrabold text-2xl sm:text-3xl text-[#9c1c1c] tabular-nums">
                  {students.length}
                </td>
              </tr>
            </tbody>
          </table>

          {/* Bottom Link Row */}
          <div className="mt-2.5 pb-1 flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
            <span className="text-[#e11d1d] font-extrabold text-lg sm:text-xl shrink-0 px-2">
              {t('otherApps')}
            </span>
            <div className="w-full flex-1 bg-white border border-[#999] px-3 py-1.5 text-center overflow-hidden">
              <a
                href={schoolInfo.otherAppsUrl}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="text-[#0055cc] hover:underline font-bold text-sm sm:text-base truncate block"
              >
                {schoolInfo.otherAppsUrl}
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* LEFT SIDEBAR */}
      <aside className="no-print order-3 lg:w-[235px] xl:w-[270px] shrink-0 sidebar-terracotta-pattern border-2 border-[#333] p-1.5 sm:p-2 flex flex-col justify-between gap-1 sm:gap-1.5 overflow-hidden">
        {filteredLeftButtons.map((btn) => (
          <button
            key={btn.id}
            type="button"
            onClick={() => setActiveModule(btn.id)}
            className={`classic-bevel-btn w-full min-h-[38px] max-h-[50px] lg:flex-1 px-2 py-1 text-center font-extrabold leading-tight cursor-pointer flex items-center justify-center whitespace-normal break-words text-balance ${
              language === 'fr' ? 'text-xs xl:text-sm' : 'text-xs sm:text-sm xl:text-base'
            }`}
          >
            <span>{t(btn.labelKey)}</span>
          </button>
        ))}
      </aside>

      {/* ACTIVE MODULE OVERLAY */}
      {activeModule === 'massar-import' && (
        <MassarImportModal
          students={students}
          staffMembers={staffMembers}
          onImportStudents={handleImportStudents}
          onImportStaff={(members, mode, targetCat) => {
            handleImportStaff(members, mode, targetCat);
            notify(`تم استيراد ${members.length} موظف(ة) بنجاح`);
          }}
          onApplyDetectedSchoolInfo={(patch) => {
            setSchoolInfo((prev) => ({
              ...prev,
              ...patch,
            }));
          }}
          onResetDefault={handleResetDefault}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'student-search' && (
        <StudentSearchModule
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          behaviorRecords={behaviorRecords}
          entryPermissions={entryPermissions}
          monthlyAbsence={monthlyAbsence}
          onAddStudent={(newStudent) => {
            setStudents((prev) => [newStudent, ...prev]);
            notify('تمت إضافة التلميذ(ة) بنجاح');
          }}
          onUpdateStudent={handleUpdateStudent}
          onDeleteStudent={(id) => {
            setStudents((prev) => prev.filter((s) => s.id !== id));
            notify('تم حذف التلميذ(ة) بنجاح', 'info');
          }}
          onDeleteStudents={(ids) => {
            const idSet = new Set(ids);
            setStudents((prev) => prev.filter((s) => !idSet.has(s.id)));
            notify(`تم حذف ${ids.length} تلميذ(ة) بنجاح`, 'info');
          }}
          onQuickEntryPermission={(student) => {
            setQuickEntryStudent(student);
            setActiveModule('entry-permission');
          }}
          onQuickPedagogicalTracking={(_student) => {
            setActiveModule('pedagogical-tracking');
          }}
          onQuickBehaviorRecord={(student) => {
            setQuickBehaviorStudent(student);
            setActiveModule('conduct-score');
          }}
          onQuickFileRequest={(student) => {
            setQuickRequestStudent(student);
            setActiveModule('file-requests');
          }}
          onQuickFileTransfer={(student) => {
            setQuickTransferStudent(student);
            setActiveModule('file-transfers');
          }}
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'pedagogical-tracking' && (
        <ErrorBoundary
          fallbackTitle="تعذر فتح نافذة التتبع التربوي"
          onReset={() => setActiveModule(null)}
        >
          <PedagogicalTrackingModule
            trackings={pedagogicalTrackings || []}
            students={filteredStudentsForUser || []}
            staffMembers={staffMembers || []}
            schoolInfo={schoolInfo}
            onSaveTracking={(updated) => {
              setPedagogicalTrackings((prev) => {
                const current = Array.isArray(prev) ? prev : [];
                const idx = current.findIndex((t) => t.studentId === updated.studentId);
                if (idx >= 0) {
                  const copy = [...current];
                  copy[idx] = updated;
                  return copy;
                }
                return [updated, ...current];
              });
            }}
            onDeleteTracking={(id) => {
              setPedagogicalTrackings((prev) =>
                Array.isArray(prev) ? prev.filter((t) => t.id !== id) : []
              );
              notify('تم حذف بطاقة التتبع التربوي', 'info');
            }}
            onNotify={notify}
            onClose={() => setActiveModule(null)}
          />
        </ErrorBoundary>
      )}

      {activeModule === 'staff-search' && (
        <StaffSearchModule
          staff={staffMembers}
          absences={staffAbsences}
          schoolInfo={schoolInfo}
          onAddStaff={(newMember) => {
            setStaffMembers((prev) => [newMember, ...prev]);
            notify('تمت إضافة الموظف(ة) بنجاح');
          }}
          onBatchAddStaff={(newMembers) => {
            handleImportStaff(newMembers, 'merge');
            notify(`تم استيراد ودمج ${newMembers.length} موظف(ة) بنجاح`);
          }}
          onUpdateStaff={(updated) =>
            setStaffMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
          }
          onDeleteStaff={(id) => {
            setStaffMembers((prev) => prev.filter((m) => m.id !== id));
            notify('تم حذف الموظف(ة) بنجاح', 'info');
          }}
          onDeleteStaffs={(ids) => {
            const idSet = new Set(ids);
            setStaffMembers((prev) => prev.filter((m) => !idSet.has(m.id)));
            notify(`تم حذف ${ids.length} موظف(ة) بنجاح`, 'info');
          }}
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'file-sorting' && (
        <FileSortingModule
          students={filteredStudentsForUser}
          onBulkUpdate={(updated) => {
            setStudents(updated);
            notify('تم تحديث ترتيب وحالة ملفات التلاميذ');
          }}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'student-stats' && (
        <StudentStatsModule students={filteredStudentsForUser} onClose={() => setActiveModule(null)} />
      )}

      {activeModule === 'absence-stats' && (
        <AbsenceStatsModule
          students={filteredStudentsForUser}
          monthlyAbsence={monthlyAbsence}
          entryPermissions={entryPermissions}
          behaviorRecords={behaviorRecords}
          onUpdateStudent={handleUpdateStudent}
          onOpenMonthlyAbsence={() => setActiveModule('monthly-absence')}
          onOpenBehaviorRegister={(student) => {
            setQuickBehaviorStudent(student ?? null);
            setActiveModule('conduct-score');
          }}
          onQuickEntryPermission={(student) => {
            setQuickEntryStudent(student);
            setActiveModule('entry-permission');
          }}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'file-requests' && (
        <FileRequestsModule
          requests={fileRequests}
          students={filteredStudentsForUser}
          initialStudent={quickRequestStudent}
          schoolInfo={schoolInfo}
          onAddRequest={(req) => {
            setFileRequests((prev) => [req, ...prev]);
            notify(`تم تسجيل طلب ملف للتلميذ(ة) ${req.studentName}`);
          }}
          onEditRequest={(req) => {
            setFileRequests((prev) => prev.map((r) => (r.id === req.id ? req : r)));
            notify('تم تعديل طلب الملف المدرسي بنجاح');
          }}
          onUpdateStatus={(id, status) => {
            setFileRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
            notify('تم تحديث وضعية طلب الملف المدرسي');
          }}
          onDelete={(id) => {
            setFileRequests((prev) => prev.filter((r) => r.id !== id));
            notify('تم حذف طلب الملف المدرسي', 'info');
          }}
          onClose={() => {
            setQuickRequestStudent(null);
            setActiveModule(null);
          }}
        />
      )}

      {activeModule === 'file-transfers' && (
        <FileTransfersModule
          transfers={fileTransfers}
          students={filteredStudentsForUser}
          initialStudent={quickTransferStudent}
          schoolInfo={schoolInfo}
          onAddTransfer={(t) => {
            setFileTransfers((prev) => [t, ...prev]);
            notify(`تم تسجيل إرسالية ملف التلميذ(ة) ${t.studentName}`);
          }}
          onEditTransfer={(tr) => {
            setFileTransfers((prev) => prev.map((t) => (t.id === tr.id ? tr : t)));
            notify('تم تعديل إرسالية الملف بنجاح');
          }}
          onUpdateStatus={(id, status) => {
            setFileTransfers((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
            notify('تم تحديث وضعية الإرسالية');
          }}
          onDelete={(id) => {
            setFileTransfers((prev) => prev.filter((t) => t.id !== id));
            notify('تم حذف سجل الإرسالية', 'info');
          }}
          onClose={() => {
            setQuickTransferStudent(null);
            setActiveModule(null);
          }}
        />
      )}

      {activeModule === 'staff-absence' && (
        <StaffAbsenceModule
          staff={staffMembers}
          absences={staffAbsences}
          schoolInfo={schoolInfo}
          currentUserLabel={currentUser ? `${currentUser.fullName} (${currentUser.role})` : undefined}
          onAddStaff={(member) => setStaffMembers((prev) => [...prev, member])}
          onAddAbsence={(record) => setStaffAbsences((prev) => [record, ...prev])}
          onUpdateAbsence={(updated) =>
            setStaffAbsences((prev) =>
              prev.map((a) => (a.id === updated.id ? updated : a))
            )
          }
          onDeleteAbsence={(id) => {
            setStaffAbsences((prev) => prev.filter((a) => a.id !== id));
            notify('تم حذف سجل الغياب', 'info');
          }}
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'conduct-score' && (
        <BehaviorRegisterModal
          students={filteredStudentsForUser}
          records={behaviorRecords}
          schoolInfo={schoolInfo}
          initialStudent={quickBehaviorStudent}
          onAddRecord={(rec) => {
            setBehaviorRecords((prev) => [rec, ...prev]);
            notify('تم تسجيل السلوك / الواقعة بنجاح');
          }}
          onEditRecord={(rec) => {
            setBehaviorRecords((prev) =>
              prev.map((r) => (r.id === rec.id ? rec : r))
            );
            notify('تم تعديل السجل بنجاح');
          }}
          onDeleteRecord={(id) => {
            setBehaviorRecords((prev) => prev.filter((r) => r.id !== id));
            notify('تم حذف السجل بنجاح', 'info');
          }}
          onOpenEntryPermission={(st) => {
            setQuickEntryStudent(st);
            setActiveModule('entry-permission');
          }}
          onClose={() => {
            setQuickBehaviorStudent(null);
            setActiveModule(null);
          }}
        />
      )}

      {activeModule === 'massar-codes-print' && (
        <MassarCodesPrintModule
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'annual-calendar' && (
        <AnnualCalendarModule
          events={calendarEvents}
          schoolInfo={schoolInfo}
          onAddEvent={(ev) => {
            setCalendarEvents((prev) => [...prev, ev]);
            notify(`تمت إضافة "${ev.title}" إلى اليومية السنوية`);
          }}
          onEditEvent={(ev) => {
            setCalendarEvents((prev) => prev.map((e) => (e.id === ev.id ? ev : e)));
            notify('تم تعديل المحطة بنجاح');
          }}
          onDeleteEvent={(id) => {
            setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
            notify('تم حذف المحطة من اليومية السنوية', 'info');
          }}
          onResetOfficialCalendar={() => {
            setCalendarEvents(INITIAL_CALENDAR_EVENTS);
            notify('تمت استعادة المقرر الوزاري 2026/2027 بنجاح');
          }}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'weekly-absence' && (
        <AbsenceSheetModule
          mode="weekly"
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          monthlyAbsenceStore={monthlyAbsence}
          onSyncAbsenceToMonthly={handleSyncWeeklyAbsenceToMonthly}
          onOpenParentContact={
            FEATURES.parentContact
              ? (studentId, className, dateStr, period) =>
                  setParentContactModal({ isOpen: true, studentId, className, dateStr, period })
              : undefined
          }
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'midweek-absence' && (
        <AbsenceSheetModule
          mode="midweek"
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          monthlyAbsenceStore={monthlyAbsence}
          onSyncAbsenceToMonthly={handleSyncWeeklyAbsenceToMonthly}
          onOpenParentContact={
            FEATURES.parentContact
              ? (studentId, className, dateStr, period) =>
                  setParentContactModal({ isOpen: true, studentId, className, dateStr, period })
              : undefined
          }
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'monthly-absence' && (
        <MonthlyAbsenceModule
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          store={monthlyAbsence}
          onUpdateStore={setMonthlyAbsence}
          onOpenParentContact={
            FEATURES.parentContact
              ? (studentId, className, dateStr, period) =>
                  setParentContactModal({ isOpen: true, studentId, className, dateStr, period })
              : undefined
          }
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {FEATURES.parentContact && activeModule === 'parent-contact-log' && (
        <ParentContactModal
          isOpen={true}
          onClose={() => setActiveModule(null)}
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          contactLogs={parentContactLogs}
          monthlyAbsenceStore={monthlyAbsence}
          entryPermissions={entryPermissions}
          behaviorRecords={behaviorRecords}
          onSaveContactLog={handleSaveParentContactLog}
          onDeleteContactLog={handleDeleteParentContactLog}
          onAutoJustifyAbsence={handleAutoJustifyAbsence}
          onUpdateStudentPhone={handleUpdateStudentPhone}
          isFr={appSettings.language === 'fr'}
        />
      )}

      {activeModule === 'entry-permission' && (
        <EntryPermissionModule
          students={filteredStudentsForUser}
          permissions={entryPermissions}
          schoolInfo={schoolInfo}
          initialStudent={quickEntryStudent}
          onAddPermission={(item) => {
            setEntryPermissions((prev) => [item, ...prev]);
            if (item.reason && (item.reason.includes('تأخر') || item.reason.toLowerCase().includes('retard'))) {
              setStudents((prev) =>
                prev.map((s) =>
                  s.id === item.studentId
                    ? { ...s, delaysCount: (s.delaysCount ?? 0) + 1 }
                    : s
                )
              );
            }
            notify(`تم إصدار ورقة السماح بالدخول للتلميذ(ة) ${item.studentName}`);
          }}
          onEditPermission={(item) => {
            setEntryPermissions((prev) => prev.map((x) => (x.id === item.id ? item : x)));
            notify('تم تعديل إذن الدخول بنجاح');
          }}
          onDeletePermission={(id) => {
            setEntryPermissions((prev) => prev.filter((x) => x.id !== id));
            notify('تم حذف إذن الدخول بنجاح', 'info');
          }}
          onClose={() => {
            setQuickEntryStudent(null);
            setActiveModule(null);
          }}
        />
      )}

      {activeModule === 'educational-clubs' && (
        <EducationalClubsModule
          clubs={educationalClubs}
          students={filteredStudentsForUser}
          schoolInfo={schoolInfo}
          onAddClub={(club) => {
            setEducationalClubs((prev) => [...prev, club]);
            notify(`تم إنشاء ${club.name}`);
          }}
          onUpdateClub={(updated) =>
            setEducationalClubs((prev) =>
              prev.map((c) => (c.id === updated.id ? updated : c))
            )
          }
          onDeleteClub={(id) => {
            setEducationalClubs((prev) => prev.filter((c) => c.id !== id));
            notify('تم حذف النادي التربوي', 'info');
          }}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'school-activities' && (
        <ErrorBoundary
          fallbackTitle="تعذر فتح نافذة الأنشطة التربوية والثقافية"
          onReset={() => setActiveModule(null)}
        >
          <SchoolActivitiesModule
            activities={schoolActivities || []}
            staffMembers={staffMembers || []}
            students={students || []}
            schoolInfo={schoolInfo}
            onAddActivity={(newAct) => {
              setSchoolActivities((prev) => [newAct, ...(Array.isArray(prev) ? prev : [])]);
              notify(`تم تسجيل نشاط: ${newAct.occasion}`);
            }}
            onUpdateActivity={(updated) => {
              setSchoolActivities((prev) =>
                (Array.isArray(prev) ? prev : []).map((a) => (a.id === updated.id ? updated : a))
              );
              notify('تم تحديث بيانات النشاط بنجاح');
            }}
            onDeleteActivity={(id) => {
              setSchoolActivities((prev) =>
                (Array.isArray(prev) ? prev : []).filter((a) => a.id !== id)
              );
              notify('تم حذف النشاط من السجل', 'info');
            }}
            onNotify={notify}
            onClose={() => setActiveModule(null)}
          />
        </ErrorBoundary>
      )}

      {activeModule === 'school-councils' && (
        <SchoolCouncilsModule
          members={councilMembers}
          meetings={councilMeetings}
          schoolInfo={schoolInfo}
          onAddMember={(member) => {
            setCouncilMembers((prev) => [...prev, member]);
            notify(`تمت إضافة ${member.name} إلى تركيبة المجلس`);
          }}
          onDeleteMember={(id) => {
            setCouncilMembers((prev) => prev.filter((m) => m.id !== id));
            notify('تم حذف العضو من المجلس', 'info');
          }}
          onAddMeeting={(meeting) => {
            setCouncilMeetings((prev) => [...prev, meeting]);
            notify('تم تسجيل اجتماع المجلس الجديد');
          }}
          onUpdateMeeting={(updated) => {
            setCouncilMeetings((prev) =>
              prev.map((m) => (m.id === updated.id ? updated : m))
            );
            notify('تم حفظ محضر وقرارات المجلس');
          }}
          onDeleteMeeting={(id) => {
            setCouncilMeetings((prev) => prev.filter((m) => m.id !== id));
            notify('تم حذف الاجتماع', 'info');
          }}
          onResetOfficialCouncils={() => {
            setCouncilMembers(INITIAL_COUNCIL_MEMBERS);
            setCouncilMeetings(INITIAL_COUNCIL_MEETINGS);
            notify('تمت استعادة البيانات التنظيمية للمجالس وفق المرسوم 2.02.376');
          }}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'school-project' && (
        <SchoolProjectModule
          project={schoolProject}
          schoolInfo={schoolInfo}
          onUpdateProject={setSchoolProject}
          onResetOfficialProject={() => setSchoolProject(INITIAL_SCHOOL_PROJECT)}
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'homework-tracking' && (
        <HomeworkTrackingModule
          items={homeworkTracking}
          classes={classList}
          schoolInfo={schoolInfo}
          staffMembers={staffMembers}
          onAddItem={(item) => {
            setHomeworkTracking((prev) => [item, ...prev]);
            notify(`تمت إضافة فرض ${item.subject} (${item.className}) للتتبع`);
          }}
          onEditItem={(item) => {
            setHomeworkTracking((prev) => prev.map((i) => (i.id === item.id ? item : i)));
            notify('تم تعديل بيانات الفرض بنجاح');
          }}
          onBulkImport={(importedItems) => {
            setHomeworkTracking(importedItems);
          }}
          onToggleDelivered={(id) => {
            setHomeworkTracking((prev) =>
              prev.map((item) =>
                item.id === id
                  ? {
                      ...item,
                      status: 'تم التسليم',
                      massarEntered: true,
                      submittedDate: new Date().toISOString().slice(0, 10),
                    }
                  : item
              )
            );
            notify('تم تأكيد تسليم أوراق الفرض والمسك في مسار');
          }}
          onDeleteItem={(id) => {
            setHomeworkTracking((prev) => prev.filter((item) => item.id !== id));
            notify('تم حذف السجل', 'info');
          }}
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {activeModule === 'settings' && (
        <SettingsModule
          schoolInfo={schoolInfo}
          appSettings={appSettings}
          staffMembers={staffMembers}
          appUsers={appUsers}
          currentUserId={currentUserId}
          licenseState={licenseState}
          backupData={{
            schoolInfo,
            appSettings,
            students,
            staffMembers,
            staffAbsences,
            calendarEvents,
            educationalClubs,
            councilMembers,
            councilMeetings,
            fileRequests,
            fileTransfers,
            entryPermissions,
            homeworkTracking,
            schoolProject,
            monthlyAbsence,
          }}
          onSaveSchoolInfo={setSchoolInfo}
          onSaveAppSettings={setAppSettings}
          onAddStaff={(member) => setStaffMembers((prev) => [...prev, member])}
          onUpdateStaff={(updated) =>
            setStaffMembers((prev) => prev.map((m) => (m.id === updated.id ? updated : m)))
          }
          onDeleteStaff={(id) => setStaffMembers((prev) => prev.filter((m) => m.id !== id))}
          onImportStaff={handleImportStaff}
          onSwitchUser={setCurrentUserId}
          onAddUser={(user) => setAppUsers((prev) => [...prev, user])}
          onUpdateUser={(updatedUser) =>
            setAppUsers((prev) => prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)))
          }
          onDeleteUser={(id) => setAppUsers((prev) => prev.filter((u) => u.id !== id))}
          onUpdateLicense={setLicenseState}
          onOpenActivationModal={() => setShowActivationModal(true)}
          onRestoreBackup={handleRestoreBackup}
          onResetCalendar={() => setCalendarEvents(INITIAL_CALENDAR_EVENTS)}
          onResetCouncils={() => {
            setCouncilMembers(INITIAL_COUNCIL_MEMBERS);
            setCouncilMeetings(INITIAL_COUNCIL_MEETINGS);
          }}
          onResetAll={handleFactoryResetAll}
          onClearAllData={handleClearAllData}
          onNotify={notify}
          onClose={() => setActiveModule(null)}
        />
      )}

      {(isLicenseLocked || showActivationModal) && (
        <ActivationModal
          licenseState={licenseState}
          onActivated={(st) => {
            setLicenseState(st);
            setShowActivationModal(false);
            notify(t('activationSuccess'), 'success');
          }}
          canDismiss={!isLicenseLocked}
          onClose={() => setShowActivationModal(false)}
        />
      )}

      {FEATURES.parentContact && parentContactModal.isOpen && (
        <ParentContactModal
          isOpen={parentContactModal.isOpen}
          onClose={() => setParentContactModal({ isOpen: false })}
          students={students}
          initialStudentId={parentContactModal.studentId}
          initialClass={parentContactModal.className}
          initialDateStr={parentContactModal.dateStr}
          initialPeriod={parentContactModal.period}
          schoolInfo={schoolInfo}
          contactLogs={parentContactLogs}
          monthlyAbsenceStore={monthlyAbsence}
          entryPermissions={entryPermissions}
          behaviorRecords={behaviorRecords}
          onSaveContactLog={handleSaveParentContactLog}
          onDeleteContactLog={handleDeleteParentContactLog}
          onAutoJustifyAbsence={handleAutoJustifyAbsence}
          onUpdateStudentPhone={handleUpdateStudentPhone}
          isFr={appSettings.language === 'fr'}
        />
      )}

      <DeveloperCertificateModal
        isOpen={showSecretCert}
        onClose={() => setShowSecretCert(false)}
        licenseState={licenseState}
      />

      <PrintPreviewModal onNotify={notify} />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
