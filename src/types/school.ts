export interface SchoolInfo {
  academy: string;
  directorate: string;
  institution: string;
  academicYear: string;
  otherAppsUrl: string;
  directorName?: string;
  supervisorName?: string;
  city?: string;
  institutionType?: 'خصوصي' | 'عمومي';
  founderName?: string;
  authorizationNumber?: string;
  logo?: string;
}

export interface AppSettings {
  deductionPerHour: number;
  minConductScore: number;
  absenceAlertHours: number;
  defaultSemester: 'الأسدوس الأول' | 'الأسدوس الثاني';
  showHijriDate: boolean;
}

export type StudentGender = 'ذكر' | 'أنثى';
export type StudentStatus = 'متمدرس' | 'وافد' | 'مغادر' | 'منقطع';

export interface Student {
  id: string;
  massarCode: string;
  lastName: string;
  firstName: string;
  className: string;
  level: string;
  birthDate: string;
  birthPlace?: string;
  gender: StudentGender;
  status: StudentStatus;
  photo?: string;
  originSchool?: string;
  destinationSchool?: string;
  repeater: boolean;
  fileNumber: string;
  shelfCode: string;
  missingDocs: string[];
  guardianName: string;
  guardianPhone: string;
  justifiedHours: number;
  unjustifiedHours: number;
  delaysCount?: number;
  ccScore: number; // المراقبة المستمرة /20
  examScore: number; // الامتحان /20
  n4Score: number; // النقطة N4 المحسوبة /20
  conductScore: number; // نقطة المواظبة /20
}

export interface FileRequest {
  id: string;
  studentName: string;
  massarCode: string;
  className: string;
  originSchool: string;
  originDirectorate: string;
  requestDate: string;
  requestNumber: string;
  status: 'قيد الانتظار' | 'تم التوصل' | 'تذكير ثانٍ';
}

export interface FileTransfer {
  id: string;
  studentName: string;
  massarCode: string;
  className: string;
  destinationSchool: string;
  destinationDirectorate: string;
  sendDate: string;
  dispatchNumber: string;
  status: 'مرسل' | 'تم الاستلام';
}

export interface EntryPermission {
  id: string;
  studentId: string;
  studentName: string;
  massarCode: string;
  className: string;
  date: string;
  time: string;
  reason: string;
  guardianPresent: boolean;
  note: string;
}

export interface HomeworkTrackingItem {
  id: string;
  teacherName: string;
  subject: string;
  className: string;
  term: 'الفرض الأول' | 'الفرض الثاني' | 'الفرض الثالث' | 'الفرض الرابع';
  semester: 'الأسدوس الأول' | 'الأسدوس الثاني';
  dueDate: string;
  submittedDate: string;
  papersCount: number;
  massarEntered: boolean;
  status: 'تم التسليم' | 'متأخر' | 'قيد الانتظار';
}

export interface CalendarEvent {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  category: 'عطلة' | 'فروض' | 'امتحان' | 'إداري';
  notes: string;
}

export interface ClubActivity {
  id: string;
  title: string;
  date: string;
  targetAudience: string;
  status: 'مبرمج' | 'منجز';
}

export interface EducationalClub {
  id: string;
  name: string;
  field: string;
  coordinator: string;
  meetingSchedule: string;
  room: string;
  status: 'نشط' | 'في طور التأسيس';
  memberIds: string[];
  activities: ClubActivity[];
}

export type CouncilType =
  | 'مجلس التدبير'
  | 'المجلس التربوي'
  | 'المجالس التعليمية'
  | 'مجالس الأقسام';

export interface CouncilMember {
  id: string;
  councilType: CouncilType;
  name: string;
  role: string;
  representativeOf: string;
  phone: string;
}

export interface CouncilMeeting {
  id: string;
  councilType: CouncilType;
  title: string;
  date: string;
  time: string;
  room: string;
  agenda: string;
  decisions: string;
  status: 'مبرمج' | 'منعقد';
}

export type StaffCategory = 'أستاذ' | 'إداري' | 'سائق' | 'مساعدة' | 'عون خدمة';

export interface StaffMember {
  id: string;
  ppr: string;
  cin?: string;
  cnss?: string;
  contractType?: 'قار' | 'غير قار' | 'بالساعات' | 'مؤقت';
  hireDate?: string;
  degree?: string; // الشهادة المحصل عليها
  address?: string; // العنوان
  email?: string; // الإيميل
  photo?: string; // الصورة الشخصية (رابط أو Base64)
  fullName: string;
  category: StaffCategory;
  role: string;
  subjectOrDept: string;
  phone: string;
}

export type StaffAbsenceType =
  | 'إذن بالغياب'
  | 'إخبار هاتفي'
  | 'غياب بدون إذن'
  | 'رخصة مرضية'
  | 'مأمورية / تكوين';

export type StaffAbsenceStatus =
  | 'في انتظار التوقيع'
  | 'متغيب حالياً'
  | 'في انتظار التبرير'
  | 'التحق بعمله';

export interface StaffAbsenceRecord {
  id: string;
  staffId: string;
  staffName: string;
  staffCategory: StaffCategory;
  ppr: string;
  role: string;
  absenceType: StaffAbsenceType;
  requestDate: string; // تاريخ طلب الإذن أو وقت التبليغ الهاتفي
  phoneCallTime?: string; // ساعة الاتصال الهاتفي عند الاقتضاء
  startDate: string;
  expectedReturnDate: string;
  resumptionDate: string;
  daysCount: number;
  reason: string;
  signedPaperReturned: boolean;
  permissionNumber: string;
  status: StaffAbsenceStatus;
  recordedBy?: string; // المستخدم الذي سجل العملية
}

export type SchoolProjectAxis =
  | 'التميز الأكاديمي واللغات والتفوق في الامتحانات'
  | 'الحياة المدرسية، الابتكار، والأنشطة الموازية'
  | 'التتبع الفردي للمتعلم والتواصل الرقمي مع الأسر'
  | 'الحكامة الخاصة، التكوين المستمر، والسلامة والنقل'
  | (string & {});

export type SchoolProjectFundingSource =
  | 'ميزانية المؤسسة (التمويل الذاتي)'
  | 'شراكات خارجية / مؤسسات داعمة'
  | 'مساهمات الأنشطة الموازية / الآباء'
  | 'بدون تكلفة'
  | (string & {});

export interface SchoolProjectActivity {
  id: string;
  axis: SchoolProjectAxis;
  title: string;
  objective: string;
  responsible: string;
  timeline: string;
  budget: number;
  fundingSource: SchoolProjectFundingSource;
  indicator: string;
  progress: number;
  status: 'مبرمج' | 'في طور الإنجاز' | 'منجز';
}

export interface SchoolProjectData {
  title: string;
  period: string;
  vision: string;
  diagnosisSummary: string;
  committeeMembers: string;
  qualityIndicators?: string;
  priorityTargets: string[];
  activities: SchoolProjectActivity[];
  axes?: string[];
}

export type BehaviorType =
  | 'مخالفة'
  | 'إنذار'
  | 'توبيخ'
  | 'التزام'
  | 'مجلس انضباط'
  | 'استدعاء ولي الأمر';

export type BehaviorCategory =
  | 'عرقلة الدرس'
  | 'عدم إحضار المقرر أو الدفتر'
  | 'عدم كتابة الدرس أثناء الحصة'
  | 'عدم إنجاز التمرين'
  | 'شجار / عنف'
  | 'هندام غير لائق'
  | 'إتلاف ممتلكات'
  | 'استخدام الهاتف'
  | 'أخرى'
  | (string & {});

export interface StudentBehaviorRecord {
  id: string;
  studentId: string;
  studentName: string;
  massarCode: string;
  className: string;
  date: string; // YYYY-MM-DD
  time?: string; // التوقيت أو الحصة
  subject?: string; // المادة الدراسية
  type: BehaviorType;
  category: BehaviorCategory;
  description: string;
  reportedBy: string; // الأستاذ أو الإدارة
  reportAttachment?: string; // تقرير المبلّغ الممسوح ضوئياً (صورة أو PDF كـ Data URL)
  guardianNotified?: boolean; // هل تم إخبار ولي الأمر
  notificationMethod?: 'اتصال هاتفي' | 'حضور مباشر' | 'استدعاء كتابي' | 'رسالة WhatsApp' | 'لم يتم الإخبار';
  commitmentSigner?: 'التلميذ فقط' | 'ولي الأمر والتلميذ' | 'التزام مصادق عليه (المقاطعة)';
  commitmentStatus?: 'في انتظار التوقيع' | 'تم التوقيع والإرجاع';
  actionTaken?: string;
  notes?: string;
  createdAt: string;
}

export type UserRole = 'مدير المؤسسة' | 'الحارس العام' | 'الكتابة';

export interface AppUser {
  id: string;
  fullName: string;
  role: UserRole;
  pin: string;
  active: boolean;
  assignedClasses?: string[]; // قائمة الأقسام المسندة للمستخدم (فارغة = جميع الأقسام بالنسبة للمدير)
}

export type LicensePlan = 'trial' | 'monthly' | 'annual' | 'lifetime' | 'legacy_grace' | 'trial_once' | 'trial_3d' | 'trial_7d';
export type LicenseStatus =
  | 'unactivated'
  | 'active'
  | 'trial'
  | 'expired'
  | 'not_started'
  | 'legacy_grace'
  | 'device_mismatch'
  | 'invalid'
  | 'clock_tampered'
  | 'unconfigured'
  | 'unavailable';

export interface LicenseState {
  deviceId: string;
  licenseId: string | null;
  institution: string | null;
  plan: LicensePlan | null;
  status: LicenseStatus;
  maxDevices: number;
  issuedAt: string | null;
  startsAt: string | null;
  expiresAt: string | null;
  renewalSequence: number;
  clockTampered: boolean;
  signatureValid: boolean;
  graceExpiresAt: string | null;
  message: string;
}

export interface MonthlyAbsenceEntry {
  unjustifiedHalves: number;
  justifiedHalves: number;
  lateCount?: number;
  dailyMarks?: Record<string, 'u' | 'j' | 'l'>; // key: "DD-AM" | "DD-PM" ('u'=غياب غير مبرر, 'j'=غياب مبرر, 'l'=تأخر)
}

export interface MonthlyAbsenceMonthData {
  workingHalfDays: number;
  entries: Record<string, MonthlyAbsenceEntry>; // key: studentId
}

export type MonthlyAbsenceStore = Record<string, MonthlyAbsenceMonthData>; // key: "YYYY-MM"

export type ParentContactMethod = 'phone' | 'whatsapp' | 'in_person';

export type ParentContactResponseStatus =
  | 'answered'          // تم الرد والاستجابة
  | 'no_answer'         // رنين بدون إجابة
  | 'closed'            // الهاتف مغلق أو خارج التغطية
  | 'wrong_number'      // الرقم غير مشغل أو خاطئ
  | 'in_person'         // حضور شخصي للإدارة
  | 'whatsapp_sent'     // تم إرسال إشعار عبر الواتساب (في انتظار الرد)
  | 'whatsapp_replied'  // تم استلام رد كتابي من الولي عبر الواتساب
  | 'whatsapp_audio'    // أرسل الولي رسالة صوتية (أوديو) عبر الواتساب
  | 'no_response_48h';  // عدم التجاوب بعد مرور المهلة (48 ساعة)

export type AbsenceParentReason =
  | 'sick'          // وعكة صحية / مرض
  | 'family'        // ظرف عائلي طارئ
  | 'unaware'       // لا علم له بالغياب وسيحضر
  | 'travel'        // سفر
  | 'other';        // سبب آخر

export type ParentContactDecision =
  | 'justified'              // قبول التبرير (تحويل الغياب لمبرر م)
  | 'pending_cert'           // في انتظار إحضار شهادة طبية
  | 'commitment'             // التزام كتابي
  | 'unjustified'            // غير مبرر
  | 'medical_cert_promised'  // وعد بإحضار شهادة طبية
  | 'summons_requested'      // مطلوب استدعاء الولي
  | 'follow_up_needed'       // إعادة الاتصال لاحقاً
  | 'notified';              // تم إشعار ولي الأمر عبر الواتساب

export interface ParentContactRecord {
  id: string;
  studentId: string;
  studentName: string;
  massarCode: string;
  className: string;
  guardianName: string;
  guardianPhone: string;
  dateStr: string;         // YYYY-MM-DD (تاريخ إجراء الاتصال)
  timeStr: string;         // HH:mm (وقت إجراء الاتصال)
  period: 'AM' | 'PM' | 'FULL_DAY';
  contactReason?: string;  // سبب الاتصال بالتفصيل (مثلاً: تغيب يوم... على الساعة...)
  absenceDate?: string;    // تاريخ الغياب المعني (YYYY-MM-DD)
  absenceTime?: string;    // وقت / حصة الغياب (مثلاً: 08:30 - 09:30 أو الحصة الأولى)
  contactMethod: ParentContactMethod;
  responseStatus: ParentContactResponseStatus;
  reasonCategory?: AbsenceParentReason;
  parentStatement: string; // ما قاله الأب / تصريح ولي الأمر
  decision: ParentContactDecision;
  responseType?: 'text' | 'audio' | 'none'; // نوع الرد المستلم من الواتساب
  responseContent?: string;               // نص الجواب أو وصف الرسالة الصوتية
  responseAudioDuration?: string;         // مدة الأوديو مثلاً 0:15
  responseAudioUrl?: string;              // رابط أو بيانات الملف الصوتي data:audio/...
  responseAudioPath?: string;             // مسار الملف الصوتي المحفوظ على قرص الحاسوب
  responseReceivedAt?: string;            // توقيت استلام الرد
  createdAt: string;       // ISO timestamp
}

export interface DiagnosticSubjectResult {
  subject: string;
  masteryLevel: 'متحكم' | 'في طور التحكم' | 'غير متحكم';
  score?: number | string;
  difficulties?: string;
  remedialPlan?: string;
}

export interface ContinuousAssessmentSubject {
  subject: string;
  exam1?: number | string | null;
  exam2?: number | string | null;
  exam3?: number | string | null;
  exam4?: number | string | null;
  status: 'متمكن' | 'غير متمكن' | 'في طور التمكن';
  supportSessionsCount: number;
  supportSessionsNotes?: string;
}

export interface SupportSessionRecord {
  id: string;
  subject: string;
  date: string;
  sessionCount: number;
  teacherName: string;
  supportType: 'دعم مدمج' | 'دعم مؤسساتي' | 'دعم فردي';
  outcome: 'تحسن ملحوظ' | 'في طور التحسن' | 'مستقر' | 'يحتاج دعم إضافي';
  notes?: string;
}

export interface StudentPedagogicalTracking {
  id: string;
  studentId: string;
  studentName: string;
  studentMassar: string;
  className: string;
  academicYear: string;
  diagnosticResults: DiagnosticSubjectResult[];
  continuousAssessments: ContinuousAssessmentSubject[];
  supportSessions: SupportSessionRecord[];
  generalObservations?: string;
  updatedAt: string;
}

export interface SchoolActivity {
  id: string;
  date: string; // التاريخ
  activityType: string; // نوع النشاط
  occasion: string; // المناسبة
  proposedActivities: string; // الأنشطة المقترحة
  completionDate: string; // تاريخ الإنجاز
  sessionsCount: number | string; // عدد الحصص
  supervisorTeacher: string; // الأستاذ(ة) المؤطر(ة)
  participatingStudents: string; // التلاميذ المشاركون
  notes: string; // الملاحظات
  createdAt: string;
}

export type ModuleId =
  | 'massar-import'
  | 'student-search'
  | 'staff-search'
  | 'file-sorting'
  | 'student-stats'
  | 'absence-stats'
  | 'file-requests'
  | 'file-transfers'
  | 'staff-absence'
  | 'conduct-score'
  | 'massar-codes-print'
  | 'annual-calendar'
  | 'weekly-absence'
  | 'midweek-absence'
  | 'monthly-absence'
  | 'parent-contact-log'
  | 'entry-permission'
  | 'educational-clubs'
  | 'school-councils'
  | 'school-project'
  | 'exam-grading'
  | 'print-n4-sheet'
  | 'homework-tracking'
  | 'pedagogical-tracking'
  | 'school-activities'
  | 'settings'
  | 'other-apps';
