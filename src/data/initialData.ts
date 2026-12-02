import type {
  AppSettings,
  AppUser,
  CalendarEvent,
  CouncilMeeting,
  CouncilMember,
  CouncilType,
  EducationalClub,
  EntryPermission,
  FileRequest,
  FileTransfer,
  HomeworkTrackingItem,
  SchoolInfo,
  SchoolProjectData,
  SchoolActivity,
  StudentPedagogicalTracking,
  StaffAbsenceRecord,
  StaffMember,
  Student,
} from '../types/school';

export const DEFAULT_SCHOOL_INFO: SchoolInfo = {
  academy: 'درعة - تافيلالت',
  directorate: 'إقليم: زاكورة',
  institution: 'مؤسسة لكتاوة للتعليم الخصوصي',
  academicYear: '2026/2027',
  otherAppsUrl: 'https://mohameddligui.toutemonecole.fr/',
  directorName: 'ذ. محمد الإدريسي',
  supervisorName: 'ذ. رشيد الدليغي',
  city: 'لكتاوة',
  institutionType: 'خصوصي',
  founderName: 'السيد(ة) المؤسس / الممثل القانوني',
  authorizationNumber: 'ترخيص أكاديمي 06.00 / 2026',
};

export const DEFAULT_SCHOOL_INFO_FR: SchoolInfo = {
  academy: 'Académie Régionale',
  directorate: 'Direction Provinciale',
  institution: 'Établissement Scolaire',
  academicYear: '2026/2027',
  otherAppsUrl: 'https://mohameddligui.toutemonecole.fr/',
  directorName: '',
  supervisorName: '',
  city: '',
  institutionType: 'خصوصي',
  founderName: '',
  authorizationNumber: '',
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  deductionPerHour: 0.5,
  minConductScore: 8,
  absenceAlertHours: 6,
  defaultSemester: 'الأسدوس الأول',
  showHijriDate: true,
};

export const DEFAULT_APP_SETTINGS_FR: AppSettings = {
  deductionPerHour: 0.5,
  minConductScore: 8,
  absenceAlertHours: 6,
  defaultSemester: 'الأسدوس الأول',
  showHijriDate: false,
};

export const INITIAL_SCHOOL_PROJECT_FR: SchoolProjectData = {
  title: 'Projet d’Établissement - Excellence et Innovation Pédagogique',
  period: '2025 - 2028',
  vision: 'Promouvoir un modèle éducatif de qualité axé sur la réussite scolaire et l’épanouissement des apprenants.',
  diagnosisSummary: 'Points forts: Équipe pédagogique engagée, climat scolaire serein. Défis: Renforcement des compétences linguistiques et numériques.',
  committeeMembers: 'Directeur, Surveillant Général, Représentants des enseignants et des parents.',
  qualityIndicators: 'Taux de réussite aux examens, assiduité, participation aux activités parascolaires.',
  priorityTargets: [
    'Amélioration continue des résultats scolaires',
    'Développement des compétences en langues et numérique',
    'Renforcement de la vie scolaire et des clubs éducatifs',
  ],
  activities: [],
};

interface ClassDef {
  name: string;
  level: string;
  count: number;
}

// Exactly 23 classes totaling 681 students to match the reference dashboard metrics
const CLASS_DEFINITIONS: ClassDef[] = [
  { name: 'جذع مشترك آداب 1', level: 'الجذع المشترك', count: 31 },
  { name: 'جذع مشترك آداب 2', level: 'الجذع المشترك', count: 30 },
  { name: 'جذع مشترك آداب 3', level: 'الجذع المشترك', count: 30 },
  { name: 'جذع مشترك علوم 1', level: 'الجذع المشترك', count: 32 },
  { name: 'جذع مشترك علوم 2', level: 'الجذع المشترك', count: 31 },
  { name: 'جذع مشترك علوم 3', level: 'الجذع المشترك', count: 30 },
  { name: 'جذع مشترك علوم 4', level: 'الجذع المشترك', count: 29 },
  { name: 'أولى باك آداب وعلوم إنسانية 1', level: 'الأولى بكالوريا', count: 30 },
  { name: 'أولى باك آداب وعلوم إنسانية 2', level: 'الأولى بكالوريا', count: 29 },
  { name: 'أولى باك آداب وعلوم إنسانية 3', level: 'الأولى بكالوريا', count: 28 },
  { name: 'أولى باك علوم تجريبية 1', level: 'الأولى بكالوريا', count: 31 },
  { name: 'أولى باك علوم تجريبية 2', level: 'الأولى بكالوريا', count: 30 },
  { name: 'أولى باك علوم تجريبية 3', level: 'الأولى بكالوريا', count: 29 },
  { name: 'أولى باك علوم اقتصادية 1', level: 'الأولى بكالوريا', count: 28 },
  { name: 'ثانية باك آداب 1', level: 'الثانية بكالوريا', count: 29 },
  { name: 'ثانية باك آداب 2', level: 'الثانية بكالوريا', count: 28 },
  { name: 'ثانية باك علوم إنسانية 1', level: 'الثانية بكالوريا', count: 30 },
  { name: 'ثانية باك علوم إنسانية 2', level: 'الثانية بكالوريا', count: 29 },
  { name: 'ثانية باك علوم فيزيائية 1', level: 'الثانية بكالوريا', count: 31 },
  { name: 'ثانية باك علوم فيزيائية 2', level: 'الثانية بكالوريا', count: 30 },
  { name: 'ثانية باك علوم فيزيائية 3', level: 'الثانية بكالوريا', count: 29 },
  { name: 'ثانية باك علوم الحياة والأرض 1', level: 'الثانية بكالوريا', count: 29 },
  { name: 'ثانية باك علوم الحياة والأرض 2', level: 'الثانية بكالوريا', count: 28 },
];

const MALE_FIRST_NAMES = [
  'محمد', 'يوسف', 'أمين', 'حمزة', 'زكرياء', 'عمر', 'أنس', 'إلياس', 'مصطفى', 'رشيد',
  'كريم', 'عبد الله', 'أيوب', 'سفيان', 'توفيق', 'المهدي', 'ياسين', 'عبد الرحيم', 'طارق', 'إبراهيم',
  'بدر', 'عثمان', 'وليد', 'سعيد', 'لحسن',
];

const FEMALE_FIRST_NAMES = [
  'فاطمة الزهراء', 'خديجة', 'سلمى', 'مريم', 'هاجر', 'نورة', 'زينب', 'آية', 'سكينة', 'إيمان',
  'سارة', 'أميمة', 'حنان', 'لبنى', 'أسماء', 'وفاء', 'غزلان', 'إكرام', 'شيماء', 'رجاء',
  'سمية', 'نادية', 'ابتسام', 'كوثر', 'صفاء',
];

const LAST_NAMES = [
  'الناصري', 'الإدريسي', 'العلمي', 'العلوي', 'بنموسى', 'الزروالي', 'أيت بنعلي', 'أيت لحسن',
  'الحداد', 'المرابط', 'الوزاني', 'البركاوي', 'السهلي', 'تازي', 'الرحماني', 'الغزاوي',
  'الشاوي', 'الدكالي', 'المنصوري', 'الكريتي', 'الحسني', 'السعدي', 'الشرقي', 'البقالي',
  'السليماني', 'أمجوض', 'أيت علي', 'بوزيد', 'الحمداوي', 'الركراكي', 'أوعلي', 'العباسي',
];

const MISSING_DOC_OPTIONS = [
  'شهادة المغادرة',
  'نسخة عقد الازدياد',
  '4 صور شمسية',
  'الملف الصحي',
  'التزام ولي الأمر',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function generateInitialStudents(): Student[] {
  const students: Student[] = [];
  let globalIndex = 1;

  CLASS_DEFINITIONS.forEach((cls, classIdx) => {
    const baseYear = cls.level === 'الجذع المشترك' ? 2010 : cls.level === 'الأولى بكالوريا' ? 2009 : 2008;

    for (let i = 0; i < cls.count; i++) {
      const isMale = (globalIndex + i) % 2 === 0;
      const firstName = isMale
        ? MALE_FIRST_NAMES[(globalIndex * 3 + i) % MALE_FIRST_NAMES.length]
        : FEMALE_FIRST_NAMES[(globalIndex * 5 + i) % FEMALE_FIRST_NAMES.length];
      const lastName = LAST_NAMES[(globalIndex * 7 + classIdx * 3 + i) % LAST_NAMES.length];

      const month = ((globalIndex + i * 3) % 12) + 1;
      const day = ((globalIndex * 5 + i) % 28) + 1;
      const birthDate = `${baseYear}-${pad2(month)}-${pad2(day)}`;

      const massarNumeric = 135000000 + globalIndex * 137 + classIdx * 19;
      const massarCode = `D${massarNumeric}`;

      const unjustifiedHours = (globalIndex + i) % 11 === 0 ? ((globalIndex % 4) + 1) * 2 : (globalIndex % 7 === 0 ? 2 : 0);
      const justifiedHours = (globalIndex + i) % 9 === 0 ? 4 : 0;

      const ccScore = Number((9.5 + ((globalIndex * 13 + i * 7) % 100) / 10).toFixed(2));
      const examScore = Number((8.5 + ((globalIndex * 17 + i * 5) % 105) / 10).toFixed(2));
      const n4Score = Number(((ccScore * 0.5) + (examScore * 0.5)).toFixed(2));
      const conductScore = Math.max(10, Number((20 - unjustifiedHours * 0.5).toFixed(1)));

      const missingDocs: string[] = [];
      if (globalIndex % 15 === 0) missingDocs.push(MISSING_DOC_OPTIONS[globalIndex % MISSING_DOC_OPTIONS.length]);
      if (globalIndex % 29 === 0) missingDocs.push(MISSING_DOC_OPTIONS[(globalIndex + 2) % MISSING_DOC_OPTIONS.length]);

      const status =
        globalIndex % 47 === 0
          ? 'وافد'
          : globalIndex % 68 === 0
          ? 'مغادر'
          : globalIndex % 85 === 0
          ? 'منقطع'
          : 'متمدرس';

      students.push({
        id: `STU-${String(globalIndex).padStart(4, '0')}`,
        massarCode,
        lastName,
        firstName,
        className: cls.name,
        level: cls.level,
        birthDate,
        gender: isMale ? 'ذكر' : 'أنثى',
        status,
        repeater: globalIndex % 14 === 0,
        fileNumber: `${classIdx + 1}-${String(i + 1).padStart(2, '0')}`,
        shelfCode: `خزانة ${Math.floor(classIdx / 6) + 1} - رف ${(classIdx % 6) + 1}`,
        missingDocs,
        guardianName: `${MALE_FIRST_NAMES[(globalIndex + 4) % MALE_FIRST_NAMES.length]} ${lastName}`,
        guardianPhone: `06${String(10000000 + ((globalIndex * 7919) % 89999999)).slice(0, 8)}`,
        justifiedHours,
        unjustifiedHours,
        ccScore: Math.min(20, ccScore),
        examScore: Math.min(20, examScore),
        n4Score: Math.min(20, n4Score),
        conductScore,
      });

      globalIndex++;
    }
  });

  return students;
}

export const INITIAL_FILE_REQUESTS: FileRequest[] = [
  {
    id: 'REQ-1',
    studentName: 'أنس العلمي',
    massarCode: 'D135004120',
    className: 'جذع مشترك علوم 1',
    originSchool: 'الثانوية الإعدادية المهدي بن تومرت',
    originDirectorate: 'زاكورة',
    requestDate: '2026-10-05',
    requestNumber: '142/2026',
    status: 'قيد الانتظار',
  },
  {
    id: 'REQ-2',
    studentName: 'سكينة أيت بنعلي',
    massarCode: 'D135012884',
    className: 'أولى باك علوم تجريبية 2',
    originSchool: 'الثانوية التأهيلية سيدي عمرو',
    originDirectorate: 'زاكورة',
    requestDate: '2026-09-24',
    requestNumber: '118/2026',
    status: 'تم التوصل',
  },
  {
    id: 'REQ-3',
    studentName: 'زكرياء المنصوري',
    massarCode: 'D135031209',
    className: 'ثانية باك علوم فيزيائية 1',
    originSchool: 'الثانوية التأهيلية محمد السادس',
    originDirectorate: 'ورزازات',
    requestDate: '2026-10-12',
    requestNumber: '169/2026',
    status: 'تذكير ثانٍ',
  },
];

export const INITIAL_FILE_TRANSFERS: FileTransfer[] = [
  {
    id: 'TRN-1',
    studentName: 'وليد الرحماني',
    massarCode: 'D135009512',
    className: 'جذع مشترك آداب 2',
    destinationSchool: 'الثانوية التأهيلية الخير',
    destinationDirectorate: 'زاكورة',
    sendDate: '2026-10-18',
    dispatchNumber: '88/2026',
    status: 'مرسل',
  },
  {
    id: 'TRN-2',
    studentName: 'هاجر الإدريسي',
    massarCode: 'D135022341',
    className: 'أولى باك آداب وعلوم إنسانية 1',
    destinationSchool: 'الثانوية التأهيلية ابن خلدون',
    destinationDirectorate: 'مراكش',
    sendDate: '2026-09-29',
    dispatchNumber: '64/2026',
    status: 'تم الاستلام',
  },
];

export const INITIAL_ENTRY_PERMISSIONS: EntryPermission[] = [
  {
    id: 'ENT-1',
    studentId: 'STU-0011',
    studentName: 'يوسف أيت لحسن',
    massarCode: 'D135001507',
    className: 'جذع مشترك آداب 1',
    date: '2026-11-17',
    time: '08:25',
    reason: 'تأخر مبرر بحضور ولي الأمر',
    guardianPresent: true,
    note: 'تم تنبيه التلميذ بعدم تكرار التأخر',
  },
  {
    id: 'ENT-2',
    studentId: 'STU-0044',
    studentName: 'مريم الناصري',
    massarCode: 'D135006047',
    className: 'جذع مشترك آداب 2',
    date: '2026-11-17',
    time: '09:10',
    reason: 'شهادة طبية (غياب يومين)',
    guardianPresent: false,
    note: 'تسليم الشهادة الطبية للحراسة العامة',
  },
];

export const INITIAL_HOMEWORK_TRACKING: HomeworkTrackingItem[] = [
  {
    id: 'HW-1',
    teacherName: 'ذ. عبد العزيز أوعلي',
    subject: 'الرياضيات',
    className: 'جذع مشترك علوم 1',
    term: 'الفرض الأول',
    semester: 'الأسدوس الأول',
    dueDate: '2026-11-10',
    submittedDate: '2026-11-09',
    papersCount: 32,
    massarEntered: true,
    status: 'تم التسليم',
  },
  {
    id: 'HW-2',
    teacherName: 'ذة. فاطمة الزروالي',
    subject: 'اللغة العربية',
    className: 'أولى باك آداب وعلوم إنسانية 1',
    term: 'الفرض الأول',
    semester: 'الأسدوس الأول',
    dueDate: '2026-11-14',
    submittedDate: '2026-11-16',
    papersCount: 30,
    massarEntered: true,
    status: 'متأخر',
  },
  {
    id: 'HW-3',
    teacherName: 'ذ. رشيد بوزيد',
    subject: 'الفيزياء والكيمياء',
    className: 'ثانية باك علوم فيزيائية 1',
    term: 'الفرض الأول',
    semester: 'الأسدوس الأول',
    dueDate: '2026-11-20',
    submittedDate: '',
    papersCount: 31,
    massarEntered: false,
    status: 'قيد الانتظار',
  },
  {
    id: 'HW-4',
    teacherName: 'ذة. خديجة المرابط',
    subject: 'علوم الحياة والأرض',
    className: 'ثانية باك علوم الحياة والأرض 1',
    term: 'الفرض الأول',
    semester: 'الأسدوس الأول',
    dueDate: '2026-11-12',
    submittedDate: '2026-11-12',
    papersCount: 29,
    massarEntered: true,
    status: 'تم التسليم',
  },
];

export const INITIAL_CALENDAR_EVENTS: CalendarEvent[] = [
  {
    id: 'CAL-01',
    title: 'توقيع محاضر الدخول لأطر الإدارة التربوية وهيئة التدريس',
    startDate: '2026-09-01',
    endDate: '2026-09-02',
    category: 'إداري',
    notes: 'ترتيب العمليات التحضيرية للدخول المدرسي (المقرر الوزاري 047.26)',
  },
  {
    id: 'CAL-02',
    title: 'انطلاق الدراسة الفعلي للموسم الدراسي 2026/2027',
    startDate: '2026-09-07',
    endDate: '2026-09-07',
    category: 'إداري',
    notes: 'استقبال التلاميذ وتوزيع اللوائح واستعمالات الزمن بمختلف المستويات',
  },
  {
    id: 'CAL-03',
    title: 'العطلة البينية الأولى',
    startDate: '2026-10-18',
    endDate: '2026-10-25',
    category: 'عطلة',
    notes: '8 أيام شاملة ليومي الأحد',
  },
  {
    id: 'CAL-04',
    title: 'عيد الوحدة',
    startDate: '2026-10-31',
    endDate: '2026-10-31',
    category: 'عطلة',
    notes: 'عطلة وطنية رسمية (يوم واحد)',
  },
  {
    id: 'CAL-05',
    title: 'ذكرى المسيرة الخضراء',
    startDate: '2026-11-06',
    endDate: '2026-11-06',
    category: 'عطلة',
    notes: 'عطلة وطنية رسمية (يوم واحد)',
  },
  {
    id: 'CAL-06',
    title: 'فترة فروض المراقبة المستمرة الأولى (الأسدوس الأول)',
    startDate: '2026-11-02',
    endDate: '2026-11-21',
    category: 'فروض',
    notes: 'تتبع تسليم أوراق التحرير ومسك النقط في مسار',
  },
  {
    id: 'CAL-07',
    title: 'عيد الاستقلال',
    startDate: '2026-11-18',
    endDate: '2026-11-18',
    category: 'عطلة',
    notes: 'عطلة وطنية رسمية (يوم واحد)',
  },
  {
    id: 'CAL-08',
    title: 'العطلة البينية الثانية',
    startDate: '2026-12-06',
    endDate: '2026-12-13',
    category: 'عطلة',
    notes: '8 أيام شاملة ليومي الأحد',
  },
  {
    id: 'CAL-09',
    title: 'فاتح السنة الميلادية 2027',
    startDate: '2027-01-01',
    endDate: '2027-01-01',
    category: 'عطلة',
    notes: 'عطلة رسمية (يوم واحد)',
  },
  {
    id: 'CAL-10',
    title: 'آخر فروض المراقبة المستمرة للأسدوس الأول (الثانوي التأهيلي)',
    startDate: '2027-01-04',
    endDate: '2027-01-09',
    category: 'فروض',
    notes: 'تشمل الجذوع المشتركة والأولى بكالوريا والثانية بكالوريا',
  },
  {
    id: 'CAL-11',
    title: 'ذكرى تقديم وثيقة الاستقلال',
    startDate: '2027-01-11',
    endDate: '2027-01-11',
    category: 'عطلة',
    notes: 'عطلة وطنية رسمية (يوم واحد)',
  },
  {
    id: 'CAL-12',
    title: 'رأس السنة الأمازيغية 2977',
    startDate: '2027-01-14',
    endDate: '2027-01-14',
    category: 'عطلة',
    notes: 'عطلة وطنية رسمية (يوم واحد)',
  },
  {
    id: 'CAL-13',
    title: 'مسك نقط الأسدوس الأول وعقد مجالس الأقسام',
    startDate: '2027-01-18',
    endDate: '2027-01-23',
    category: 'إداري',
    notes: 'تسليم النقط النهائية واستخراج بيانات النقط للأسدوس الأول',
  },
  {
    id: 'CAL-14',
    title: 'عطلة منتصف السنة الدراسية',
    startDate: '2027-01-24',
    endDate: '2027-01-31',
    category: 'عطلة',
    notes: '8 أيام بين الأسدوس الأول والأسدوس الثاني',
  },
  {
    id: 'CAL-15',
    title: 'انطلاق الدراسة بالأسدوس الثاني',
    startDate: '2027-02-01',
    endDate: '2027-02-01',
    category: 'إداري',
    notes: 'استئناف الدراسة ومراقبة مواظبة التلاميذ',
  },
  {
    id: 'CAL-16',
    title: 'عيد الفطر المبارك (29 رمضان - 2 شوال 1448)',
    startDate: '2027-03-09',
    endDate: '2027-03-12',
    category: 'عطلة',
    notes: 'عطلة دينية (3 إلى 4 أيام تخضع للتحقق الرسمي حسب الرؤية الشرعية)',
  },
  {
    id: 'CAL-17',
    title: 'العطلة البينية الثالثة',
    startDate: '2027-03-21',
    endDate: '2027-03-28',
    category: 'عطلة',
    notes: '8 أيام شاملة ليومي الأحد',
  },
  {
    id: 'CAL-18',
    title: 'عيد الشغل',
    startDate: '2027-05-01',
    endDate: '2027-05-01',
    category: 'عطلة',
    notes: 'عطلة رسمية (يوم واحد)',
  },
  {
    id: 'CAL-19',
    title: 'العطلة البينية الرابعة',
    startDate: '2027-05-09',
    endDate: '2027-05-16',
    category: 'عطلة',
    notes: '8 أيام شاملة ليومي الأحد',
  },
  {
    id: 'CAL-20',
    title: 'آخر فروض المراقبة المستمرة للأسدوس الثاني (1 باك و2 باك)',
    startDate: '2027-05-17',
    endDate: '2027-05-22',
    category: 'فروض',
    notes: 'إنهاء فروض الأسدوس الثاني لسلك البكالوريا وحساب نقط المراقبة',
  },
  {
    id: 'CAL-21',
    title: 'عيد الأضحى المبارك (9 - 11 ذي الحجة 1448)',
    startDate: '2027-05-16',
    endDate: '2027-05-18',
    category: 'عطلة',
    notes: 'عطلة دينية (3 أيام تخضع للتحقق الرسمي حسب الرؤية الشرعية)',
  },
  {
    id: 'CAL-22',
    title: 'فترة الإعداد الجماعي للامتحانات الإشهادية (1 باك و2 باك)',
    startDate: '2027-05-24',
    endDate: '2027-05-31',
    category: 'إداري',
    notes: 'حصص الدعم والمراجعة وإعداد قاعات الامتحان ولوائح المترشحين',
  },
  {
    id: 'CAL-23',
    title: 'الامتحان الوطني الموحد للبكالوريا — الدورة العادية (2 باك)',
    startDate: '2027-06-01',
    endDate: '2027-06-03',
    category: 'امتحان',
    notes: 'جميع الشعب والمسالك (العلمية، الأدبية، التقنية، والأصيلة)',
  },
  {
    id: 'CAL-24',
    title: 'الامتحان الجهوي الموحد للسنة الأولى بكالوريا — الدورة العادية',
    startDate: '2027-06-03',
    endDate: '2027-06-04',
    category: 'امتحان',
    notes: 'امتحان السنة الأولى بكالوريا والمترشحين الأحرار',
  },
  {
    id: 'CAL-25',
    title: 'فاتح محرم 1449 (رأس السنة الهجرية)',
    startDate: '2027-06-06',
    endDate: '2027-06-06',
    category: 'عطلة',
    notes: 'عطلة دينية (يوم واحد يخضع للتحقق الرسمي)',
  },
  {
    id: 'CAL-26',
    title: 'الإعلان عن نتائج الدورة العادية للبكالوريا',
    startDate: '2027-06-19',
    endDate: '2027-06-19',
    category: 'إداري',
    notes: 'نشر النتائج وإعداد لوائح المستدركين',
  },
  {
    id: 'CAL-27',
    title: 'آخر فروض المراقبة المستمرة للأسدوس الثاني (الجذوع المشتركة)',
    startDate: '2027-06-21',
    endDate: '2027-06-26',
    category: 'فروض',
    notes: 'إنهاء المراقبة المستمرة ومسْك النقط في منظومة مسار',
  },
  {
    id: 'CAL-28',
    title: 'مجالس الأقسام والتوجيه ونهاية السنة (الجذوع و1 باك)',
    startDate: '2027-06-28',
    endDate: '2027-06-30',
    category: 'إداري',
    notes: 'البت في قرارات النجاح والتوجيه وتسليم بيانات النقط',
  },
  {
    id: 'CAL-29',
    title: 'الدورة الاستدراكية للامتحان الوطني للبكالوريا (2 باك)',
    startDate: '2027-07-01',
    endDate: '2027-07-03',
    category: 'امتحان',
    notes: 'إجراء اختبارات الدورة الاستدراكية للثانية بكالوريا',
  },
  {
    id: 'CAL-30',
    title: 'الدورة الاستدراكية للامتحان الجهوي (1 باك)',
    startDate: '2027-07-04',
    endDate: '2027-07-05',
    category: 'امتحان',
    notes: 'إجراء اختبارات الدورة الاستدراكية للأولى بكالوريا',
  },
  {
    id: 'CAL-31',
    title: 'الإعلان عن نتائج الدورة الاستدراكية للبكالوريا وتوقيع محاضر الخروج',
    startDate: '2027-07-10',
    endDate: '2027-07-10',
    category: 'إداري',
    notes: 'اختتام الموسم الدراسي 2026/2027',
  },
];

export const INITIAL_EDUCATIONAL_CLUBS: EducationalClub[] = [
  {
    id: 'CLUB-1',
    name: 'نادي البيئة والتنمية المستدامة',
    field: 'البيئة والصحة',
    coordinator: 'ذة. خديجة المرابط',
    meetingSchedule: 'السبت 10:00 - 12:00',
    room: 'قاعة الأنشطة / ساحة المؤسسة',
    status: 'نشط',
    memberIds: ['STU-0001', 'STU-0004', 'STU-0012', 'STU-0035', 'STU-0062', 'STU-0098'],
    activities: [
      {
        id: 'ACT-1',
        title: 'حملة التشجير وتزيين فضاءات الثانوية',
        date: '2026-10-14',
        targetAudience: 'تلاميذ الجذوع المشتركة',
        status: 'منجز',
      },
      {
        id: 'ACT-2',
        title: 'ورشة حول تدبير الماء بالواحات والمناطق القاحلة',
        date: '2026-11-28',
        targetAudience: 'جميع المستويات',
        status: 'مبرمج',
      },
    ],
  },
  {
    id: 'CLUB-2',
    name: 'نادي القراءة والإبداع الأدبي',
    field: 'الثقافة والفنون',
    coordinator: 'ذة. فاطمة الزروالي',
    meetingSchedule: 'الأربعاء 15:00 - 17:00',
    room: 'الخزانة المدرسية',
    status: 'نشط',
    memberIds: ['STU-0002', 'STU-0009', 'STU-0021', 'STU-0048', 'STU-0115'],
    activities: [
      {
        id: 'ACT-3',
        title: 'مسابقة تحدي القراءة والخط العربي',
        date: '2026-11-12',
        targetAudience: 'جميع المستويات',
        status: 'منجز',
      },
      {
        id: 'ACT-4',
        title: 'أمسية شعرية وقراءة في مؤلفات أدبية',
        date: '2026-12-19',
        targetAudience: 'تلاميذ الآداب والعلوم الإنسانية',
        status: 'مبرمج',
      },
    ],
  },
  {
    id: 'CLUB-3',
    name: 'نادي المواطنة وحقوق الإنسان',
    field: 'المواطنة والسلوك المدني',
    coordinator: 'ذ. مصطفى العلمي',
    meetingSchedule: 'الجمعة 14:30 - 16:30',
    room: 'القاعة متعددة الوسائط',
    status: 'نشط',
    memberIds: ['STU-0007', 'STU-0018', 'STU-0044', 'STU-0088', 'STU-0140'],
    activities: [
      {
        id: 'ACT-5',
        title: 'احتفالية ذكرى المسيرة الخضراء وعيد الاستقلال',
        date: '2026-11-16',
        targetAudience: 'كافة تلاميذ المؤسسة',
        status: 'منجز',
      },
    ],
  },
  {
    id: 'CLUB-4',
    name: 'نادي الإعلاميات والبرمجة',
    field: 'العلوم والتكنولوجيا',
    coordinator: 'ذ. عبد العزيز أوعلي',
    meetingSchedule: 'السبت 14:30 - 16:30',
    room: 'قاعة الإعلاميات 1',
    status: 'نشط',
    memberIds: ['STU-0015', 'STU-0027', 'STU-0053', 'STU-0102', 'STU-0210', 'STU-0315'],
    activities: [
      {
        id: 'ACT-6',
        title: 'ورشة أساسيات الخوارزميات والذكاء الاصطناعي',
        date: '2026-12-02',
        targetAudience: 'أولى وثانية باك علوم',
        status: 'مبرمج',
      },
    ],
  },
  {
    id: 'CLUB-5',
    name: 'الجمعية الرياضية المدرسية',
    field: 'الرياضة والتربية البدنية',
    coordinator: 'ذ. رشيد بوزيد',
    meetingSchedule: 'الأربعاء والجمعة 16:00 - 18:00',
    room: 'الملاعب الرياضية',
    status: 'نشط',
    memberIds: ['STU-0003', 'STU-0011', 'STU-0029', 'STU-0074', 'STU-0160', 'STU-0250'],
    activities: [
      {
        id: 'ACT-7',
        title: 'العدو الريفي المدرسي الإقليمي',
        date: '2026-11-11',
        targetAudience: 'المنتخب الرياضي للمؤسسة',
        status: 'منجز',
      },
      {
        id: 'ACT-8',
        title: 'دوري بين الأقسام في كرة القدم المصغرة',
        date: '2026-12-26',
        targetAudience: 'جميع الأقسام',
        status: 'مبرمج',
      },
    ],
  },
];

export interface CouncilOfficialSpec {
  councilType: CouncilType;
  articles: string;
  frequency: string;
  compositionSummary: string[];
  duties: string[];
}

export const COUNCIL_OFFICIAL_SPECS: Record<CouncilType, CouncilOfficialSpec> = {
  'مجلس التدبير': {
    councilType: 'مجلس التدبير',
    articles: 'المواد 18 و19 و20 من المرسوم رقم 2.02.376',
    frequency: 'مرتان في السنة على الأقل (دورة بداية السنة الدراسية ودورة نهاية السنة الدراسية)، وكلما دعت الضرورة.',
    compositionSummary: [
      'مدير المؤسسة (رئيساً)',
      'ناظر الدروس ومدير الدراسة (عند الاقتضاء)',
      'الحراس العامون للخارجية والداخلية',
      'ممثل واحد عن هيئة التدريس عن كل مادة دراسية',
      'مسير المصالح الاقتصادية',
      'مستشار في التوجيه والتخطيط التربوي',
      'ممثلان اثنان عن الأطر الإدارية والتقنية',
      'رئيس جمعية آباء وأمهات وأولياء التلاميذ',
      'ممثل عن المجلس الجماعي الذي توجد المؤسسة في نفوذه الترابي',
    ],
    duties: [
      'اقتراح النظام الداخلي للمؤسسة وعرضه على مصادقة مجلس الأكاديمية الجهوية للتربية والتكوين.',
      'دراسة برامج عمل المجلس التربوي والمجالس التعليمية والمصادقة عليها وإدراجها ضمن برنامج عمل المؤسسة.',
      'دراسة برنامج العمل السنوي الخاص بأنشطة المؤسسة وتتبع مراحل إنجازه.',
      'الاطلاع على القرارات الصادرة عن المجالس الأخرى ونتائج أعمالها واستغلال معطياتها للرفع من مستوى التدبير.',
      'دراسة التدابير الملائمة لضمان صيانة المؤسسة والمحافظة على ممتلكاتها.',
      'إبداء الرأي بشأن مشاريع اتفاقيات الشراكة التي تعتزم المؤسسة إبرامها.',
      'دراسة حاجيات المؤسسة للسنة الدراسية الموالية والمصادقة على التقرير السنوي العام (الإداري والمالي والمحاسبي).',
    ],
  },
  'المجلس التربوي': {
    councilType: 'المجلس التربوي',
    articles: 'المواد 23 و24 و25 من المرسوم رقم 2.02.376',
    frequency: 'دورتان في السنة على الأقل، وكلما دعت الضرورة بدعوة من رئيسه.',
    compositionSummary: [
      'مدير المؤسسة (رئيساً)',
      'ناظر المؤسسة / مدير الدراسة (إن وجد)',
      'الحراس العامون للخارجية والداخلية',
      'ممثل واحد عن هيئة التدريس عن كل مادة دراسية',
      'مستشار في التوجيه والتخطيط التربوي',
      'رئيس جمعية آباء وأمهات وأولياء التلاميذ بالمؤسسة',
    ],
    duties: [
      'إعداد مشاريع البرامج السنوية للعمل التربوي وبرامج الأنشطة الداعمة والموازية وتتبع تنفيذها وتقويمها.',
      'تقديم اقتراحات بشأن البرامج والمناهج التعليمية وعرضها على مجلس الأكاديمية الجهوية.',
      'التنسيق بين مختلف المواد الدراسية لضمان تكامل المضامين التربوية.',
      'إبداء الرأي بشأن توزيع التلاميذ على الأقسام وكيفيات استعمال الحجرات واستعمالات الزمن.',
      'برمجة الاختبارات والامتحانات على صعيد المؤسسة والمساهمة في تتبع مختلف عمليات إنجازها.',
      'دراسة طلبات المساعدة الاجتماعية واقتراح التلاميذ المترشحين للاستفادة منها وعرضها على مجلس التدبير.',
    ],
  },
  'المجالس التعليمية': {
    councilType: 'المجالس التعليمية',
    articles: 'المواد 26 و27 و28 من المرسوم رقم 2.02.376',
    frequency: 'دورتان في السنة على الأقل لكل مادة دراسية، وكلما دعت الضرورة.',
    compositionSummary: [
      'مدير المؤسسة (رئيساً)',
      'مدير الدراسة (في حالة توفر أقسام تحضيرية أو تقني عالي)',
      'ناظر المؤسسة',
      'جميع مدرسي المادة الدراسية بالمؤسسة',
    ],
    duties: [
      'دراسة وضعية تدريس المادة الدراسية وتحديد حاجياتها التربوية والمخبرية والديداكتيكية.',
      'مناقشة المشاكل والمعوقات التي تعترض تطبيق المناهج الدراسية وتقديم اقتراحات لتجاوزها.',
      'التنسيق أفقياً وعمودياً بين مدرسي المادة الواحدة وتوحيد التوجيهات التربوية.',
      'وضع برمجة للعمليات التقويمية (فروض المراقبة المستمرة والامتحانات المحلية) الخاصة بالمادة.',
      'اختيار الكتب المدرسية والمراجع الملائمة لتدريس المادة وعرضها على المجلس التربوي قصد المصادقة.',
      'تحديد حاجيات التكوين المستمر لفائدة أساتذة المادة.',
      'اقتراح توزيع الحصص الخاصة بكل مادة دراسية كأرضية لإعداد جداول الحصص.',
    ],
  },
  'مجالس الأقسام': {
    councilType: 'مجالس الأقسام',
    articles: 'المواد 29 و30 و31 من المرسوم رقم 2.02.376',
    frequency: 'في نهاية الدورات الدراسية المحددة بموجب النظام المدرسي الجاري به العمل، أو كهيئة تأديبية عند الاقتضاء.',
    compositionSummary: [
      'مدير المؤسسة (رئيساً)',
      'ناظر المؤسسة / مدير الدراسة (عند الاقتضاء)',
      'الحراس العامون للخارجية والداخلية المعنيون بالقسم',
      'مستشار في التوجيه والتخطيط التربوي',
      'جميع الأساتذة المدرسون للقسم المعني',
      'ممثل عن جمعية آباء وأمهات وأولياء التلاميذ',
      'ممثل عن تلامذة القسم المعني (يُضاف عند اجتماع المجلس كهيئة تأديبية)',
    ],
    duties: [
      'النظر بصفة دورية في نتائج التلاميذ واتخاذ قرارات التقدير (لوحة الشرف، التشجيع، التنويه) أو التنبيه.',
      'تحليل واستغلال نتائج التحصيل الدراسي قصد تحديد وتنظيم عمليات الدعم التربوي والتقوية.',
      'اتخاذ قرارات انتقال التلاميذ إلى المستويات الموالية أو السماح لهم بالتكرار أو الفصل في نهاية السنة الدراسية.',
      'دراسة وتحليل طلبات التوجيه وإعادة التوجيه والبت فيها وفق الضوابط التنظيمية.',
      'اتخاذ القرارات التأديبية في حق التلاميذ غير المنضبطين وفق مقتضيات النظام الداخلي عند انعقاده كهيئة تأديبية.',
    ],
  },
};

export const INITIAL_COUNCIL_MEMBERS: CouncilMember[] = [
  // مجلس التدبير (الثانوي التأهيلي)
  { id: 'CM-01', councilType: 'مجلس التدبير', name: 'ذ. محمد أمجوض', role: 'مدير المؤسسة (رئيس المجلس)', representativeOf: 'الإدارة التربوية', phone: '0661112233' },
  { id: 'CM-02', councilType: 'مجلس التدبير', name: 'ذ. عبد الكريم السليماني', role: 'ناظر الدروس', representativeOf: 'الإدارة التربوية', phone: '0661223344' },
  { id: 'CM-03', councilType: 'مجلس التدبير', name: 'ذ. محمد دليكي', role: 'الحارس العام للخارجية', representativeOf: 'الحراسة العامة', phone: '0662223344' },
  { id: 'CM-04', councilType: 'مجلس التدبير', name: 'ذ. لحسن أيت علي', role: 'مسير المصالح الاقتصادية', representativeOf: 'المصالح الاقتصادية', phone: '0663334455' },
  { id: 'CM-05', councilType: 'مجلس التدبير', name: 'ذ. توفيق الرحماني', role: 'مستشار في التوجيه التربوي', representativeOf: 'التوجيه والتخطيط التربوي', phone: '0667778899' },
  { id: 'CM-06', councilType: 'مجلس التدبير', name: 'ذة. فاطمة الزروالي', role: 'ممثلة مادة اللغة العربية', representativeOf: 'هيئة التدريس', phone: '0666667788' },
  { id: 'CM-07', councilType: 'مجلس التدبير', name: 'ذ. عبد العزيز أوعلي', role: 'ممثل مادة الرياضيات', representativeOf: 'هيئة التدريس', phone: '0664445566' },
  { id: 'CM-08', councilType: 'مجلس التدبير', name: 'ذ. رشيد بوزيد', role: 'ممثل مادة الفيزياء والكيمياء', representativeOf: 'هيئة التدريس', phone: '0668889900' },
  { id: 'CM-09', councilType: 'مجلس التدبير', name: 'ذة. خديجة المرابط', role: 'ممثلة مادة علوم الحياة والأرض', representativeOf: 'هيئة التدريس', phone: '0669990011' },
  { id: 'CM-10', councilType: 'مجلس التدبير', name: 'السيدة نادية الوزاني', role: 'ممثلة الأطر الإدارية والتقنية (1)', representativeOf: 'الأطر الإدارية والتقنية', phone: '0661987654' },
  { id: 'CM-11', councilType: 'مجلس التدبير', name: 'السيد عمر الحداد', role: 'ممثل الأطر الإدارية والتقنية (2)', representativeOf: 'الأطر الإدارية والتقنية', phone: '0662987654' },
  { id: 'CM-12', councilType: 'مجلس التدبير', name: 'السيد إبراهيم الناصري', role: 'رئيس جمعية آباء وأولياء التلاميذ', representativeOf: 'جمعية الآباء والأولياء', phone: '0665556677' },
  { id: 'CM-13', councilType: 'مجلس التدبير', name: 'السيد مبارك أيت بنعلي', role: 'ممثل المجلس الجماعي', representativeOf: 'الجماعة الترابية', phone: '0663987654' },

  // المجلس التربوي
  { id: 'CM-14', councilType: 'المجلس التربوي', name: 'ذ. محمد أمجوض', role: 'مدير المؤسسة (رئيس المجلس)', representativeOf: 'الإدارة التربوية', phone: '0661112233' },
  { id: 'CM-15', councilType: 'المجلس التربوي', name: 'ذ. عبد الكريم السليماني', role: 'ناظر المؤسسة', representativeOf: 'الإدارة التربوية', phone: '0661223344' },
  { id: 'CM-16', councilType: 'المجلس التربوي', name: 'ذ. محمد دليكي', role: 'الحارس العام للخارجية', representativeOf: 'الحراسة العامة', phone: '0662223344' },
  { id: 'CM-17', councilType: 'المجلس التربوي', name: 'ذ. توفيق الرحماني', role: 'مستشار في التوجيه التربوي', representativeOf: 'التوجيه التربوي', phone: '0667778899' },
  { id: 'CM-18', councilType: 'المجلس التربوي', name: 'ذة. فاطمة الزروالي', role: 'منسقة مادة اللغة العربية', representativeOf: 'هيئة التدريس', phone: '0666667788' },
  { id: 'CM-19', councilType: 'المجلس التربوي', name: 'ذ. عبد العزيز أوعلي', role: 'منسق مادة الرياضيات', representativeOf: 'هيئة التدريس', phone: '0664445566' },
  { id: 'CM-20', councilType: 'المجلس التربوي', name: 'ذ. مصطفى العلمي', role: 'منسق مادة الاجتماعيات والفلسفة', representativeOf: 'هيئة التدريس', phone: '0661239876' },
  { id: 'CM-21', councilType: 'المجلس التربوي', name: 'ذة. سارة الإدريسي', role: 'منسقة اللغات الأجنبية', representativeOf: 'هيئة التدريس', phone: '0664567890' },
  { id: 'CM-22', councilType: 'المجلس التربوي', name: 'السيد إبراهيم الناصري', role: 'رئيس جمعية آباء وأولياء التلاميذ', representativeOf: 'جمعية الآباء والأولياء', phone: '0665556677' },

  // المجالس التعليمية
  { id: 'CM-23', councilType: 'المجالس التعليمية', name: 'ذ. محمد أمجوض', role: 'مدير المؤسسة (رئيس المجلس)', representativeOf: 'الإدارة التربوية', phone: '0661112233' },
  { id: 'CM-24', councilType: 'المجالس التعليمية', name: 'ذ. عبد الكريم السليماني', role: 'ناظر المؤسسة', representativeOf: 'الإدارة التربوية', phone: '0661223344' },
  { id: 'CM-25', councilType: 'المجالس التعليمية', name: 'ذ. عبد العزيز أوعلي', role: 'منسق المجلس التعليمي للرياضيات', representativeOf: 'أساتذة الرياضيات', phone: '0664445566' },
  { id: 'CM-26', councilType: 'المجالس التعليمية', name: 'ذ. رشيد بوزيد', role: 'منسق المجلس التعليمي للفيزياء والكيمياء', representativeOf: 'أساتذة العلوم الفيزيائية', phone: '0668889900' },
  { id: 'CM-27', councilType: 'المجالس التعليمية', name: 'ذة. خديجة المرابط', role: 'منسقة المجلس التعليمي لعلوم الحياة والأرض', representativeOf: 'أساتذة علوم الحياة والأرض', phone: '0669990011' },
  { id: 'CM-28', councilType: 'المجالس التعليمية', name: 'ذة. فاطمة الزروالي', role: 'منسقة المجلس التعليمي للغة العربية', representativeOf: 'أساتذة اللغة العربية', phone: '0666667788' },
  { id: 'CM-29', councilType: 'المجالس التعليمية', name: 'ذة. سارة الإدريسي', role: 'منسقة المجلس التعليمي للغات الأجنبية', representativeOf: 'أساتذة الفرنسية والإنجليزية', phone: '0664567890' },

  // مجالس الأقسام
  { id: 'CM-30', councilType: 'مجالس الأقسام', name: 'ذ. محمد أمجوض', role: 'مدير المؤسسة (رئيس المجلس)', representativeOf: 'الإدارة التربوية', phone: '0661112233' },
  { id: 'CM-31', councilType: 'مجالس الأقسام', name: 'ذ. عبد الكريم السليماني', role: 'ناظر المؤسسة', representativeOf: 'الإدارة التربوية', phone: '0661223344' },
  { id: 'CM-32', councilType: 'مجالس الأقسام', name: 'ذ. محمد دليكي', role: 'الحارس العام للخارجية المعني بالقسم', representativeOf: 'الحراسة العامة', phone: '0662223344' },
  { id: 'CM-33', councilType: 'مجالس الأقسام', name: 'ذ. توفيق الرحماني', role: 'مستشار في التوجيه التربوي', representativeOf: 'التوجيه التربوي', phone: '0667778899' },
  { id: 'CM-34', councilType: 'مجالس الأقسام', name: 'ذ. مصطفى العلمي', role: 'أستاذ منسق عن هيئة تدريس القسم', representativeOf: 'أساتذة القسم المعني', phone: '0661239876' },
  { id: 'CM-35', councilType: 'مجالس الأقسام', name: 'السيد إبراهيم الناصري', role: 'ممثل جمعية آباء وأولياء التلاميذ', representativeOf: 'جمعية الآباء والأولياء', phone: '0665556677' },
  { id: 'CM-36', councilType: 'مجالس الأقسام', name: 'مندوب(ة) القسم المعني', role: 'ممثل تلاميذ القسم (عند الانعقاد كهيئة تأديبية)', representativeOf: 'تلاميذ القسم', phone: '-' },
];

export const INITIAL_COUNCIL_MEETINGS: CouncilMeeting[] = [
  {
    id: 'MEET-1',
    councilType: 'مجلس التدبير',
    title: 'الدورة الأولى (بداية السنة): تحديد التوجهات العامة والنظام الداخلي',
    date: '2026-09-25',
    time: '15:00',
    room: 'قاعة الاجتماعات',
    agenda:
      '1. المصادقة على مشروع النظام الداخلي للمؤسسة وفق المرسوم 2.02.376.\n2. دراسة والموافقة على برنامج العمل السنوي للمؤسسة وبرامج المجلس التربوي والمجالس التعليمية.\n3. دراسة التدابير الملائمة لصيانة المؤسسة والمحافظة على ممتلكاتها.',
    decisions:
      'المصادقة على النظام الداخلي للموسم 2026/2027، واعتماد مشروع المؤسسة المندمج وخطة تأهيل الفضاءات التربوية.',
    status: 'منعقد',
  },
  {
    id: 'MEET-2',
    councilType: 'المجالس التعليمية',
    title: 'الدورة الأولى: دراسة وضعية تدريس المواد وبرمجة التقويمات',
    date: '2026-09-28',
    time: '10:00',
    room: 'قاعة الأساتذة',
    agenda:
      '1. تشخيص مكتسبات التلاميذ وتحديد حاجيات الدعم.\n2. التنسيق الأفقي والعمودي في تنفيذ المقررات.\n3. وضع برمجة فروض المراقبة المستمرة واقتراح الكتب المدرسية.',
    decisions:
      'توحيد جدولة الفروض المحروسة بالأسدوس الأول وإحداث بنك مشترك للموارد الرقمية بكل مادة.',
    status: 'منعقد',
  },
  {
    id: 'MEET-3',
    councilType: 'المجلس التربوي',
    title: 'الدورة الأولى: إعداد برنامج الأنشطة الداعمة وتدبير المساعدات الاجتماعية',
    date: '2026-10-15',
    time: '16:00',
    room: 'القاعة متعددة الوسائط',
    agenda:
      '1. إعداد البرنامج السنوي للأندية التربوية والأنشطة الموازية.\n2. إبداء الرأي في توزيع التلاميذ واستعمال الحجرات.\n3. دراسة طلبات المساعدة الاجتماعية واقتراح المستفيدين.',
    decisions:
      'اعتماد برنامج الأندية التربوية (5 أندية مفعّلة) ورفع لائحة التلاميذ المستفيدين من الدعم الاجتماعي لمجلس التدبير.',
    status: 'منعقد',
  },
  {
    id: 'MEET-4',
    councilType: 'المجالس التعليمية',
    title: 'اجتماع تنسيقي لتوحيد الفروض وتقويم حصيلة الأسدوس الأول',
    date: '2026-11-24',
    time: '14:30',
    room: 'قاعة الأساتذة',
    agenda:
      '1. تتبع نسبة إنجاز المقررات الدراسية.\n2. تحليل معيقات تطبيق المناهج في بعض الشعب.\n3. تحديد حاجيات التكوين المستمر لفائدة الأساتذة.',
    decisions: '',
    status: 'مبرمج',
  },
  {
    id: 'MEET-5',
    councilType: 'مجالس الأقسام',
    title: 'مجالس الأقسام لنهاية الأسدوس الأول 2026/2027 (المادة 31)',
    date: '2027-01-21',
    time: '09:00',
    room: 'قاعة الاجتماعات',
    agenda:
      '1. النظر في نتائج التلاميذ ومنح قرارات التقدير والتنويه.\n2. استغلال نتائج التحصيل لبرمجة حصص الدعم والتقوية بالأسدوس الثاني.\n3. تتبع حالات الغياب والسلوك.',
    decisions: '',
    status: 'مبرمج',
  },
  {
    id: 'MEET-6',
    councilType: 'المجلس التربوي',
    title: 'الدورة الثانية: تتبع وتقويم الأنشطة التربوية وبرمجة الامتحانات',
    date: '2027-03-18',
    time: '15:30',
    room: 'القاعة متعددة الوسائط',
    agenda:
      '1. تقويم حصيلة الأنشطة المنجزة بالأسدوس الأول.\n2. برمجة الاختبارات والامتحانات التجريبية والإشهادية.\n3. تنسيق خطة المراجعة والإعداد الجماعي للبكالوريا.',
    decisions: '',
    status: 'مبرمج',
  },
  {
    id: 'MEET-7',
    councilType: 'مجلس التدبير',
    title: 'الدورة الثانية (نهاية السنة): المصادقة على التقرير السنوي العام وحاجيات الموسم المقبل',
    date: '2027-06-29',
    time: '10:00',
    room: 'قاعة الاجتماعات',
    agenda:
      '1. دراسة والمصادقة على التقرير السنوي العام المتعلق بنشاط وسير المؤسسة (الإداري والمالي والمحاسبي).\n2. دراسة مشاريع اتفاقيات الشراكة.\n3. تحديد حاجيات المؤسسة من الموارد البشرية والتجهيزات للموسم 2027/2028.',
    decisions: '',
    status: 'مبرمج',
  },
  {
    id: 'MEET-8',
    councilType: 'مجالس الأقسام',
    title: 'مجالس الأقسام والتوجيه ونهاية السنة الدراسية 2026/2027',
    date: '2027-06-30',
    time: '09:00',
    room: 'قاعات المؤسسة',
    agenda:
      '1. البت في قرارات الانتقال والتكرار والفصل بنهاية السنة.\n2. دراسة والبت في طلبات التوجيه وإعادة التوجيه.\n3. المصادقة على لوائح المتفوقين.',
    decisions: '',
    status: 'مبرمج',
  },
];

export const INITIAL_APP_USERS: AppUser[] = [
  { id: 'USR-1', fullName: 'ذ. محمد الإدريسي', role: 'مدير المؤسسة', pin: '1234', active: true, assignedClasses: [] },
  { id: 'USR-2', fullName: 'ذ. رشيد الدليغي', role: 'الحارس العام', pin: '0000', active: true, assignedClasses: [] },
  { id: 'USR-3', fullName: 'السيدة خديجة أوعزيز', role: 'الكتابة', pin: '1111', active: true, assignedClasses: [] },
];

export const INITIAL_STAFF_MEMBERS: StaffMember[] = [
  { id: 'STF-1', ppr: '1482910', cin: 'PA148291', cnss: '198451200', contractType: 'قار', hireDate: '2021-09-01', fullName: 'ذ. عبد العزيز أوعلي', category: 'أستاذ', role: 'أستاذ التعليم الثانوي التأهيلي', subjectOrDept: 'الرياضيات', degree: 'الإجازة في العلوم الرياضية', address: 'حي النهضة، زاكورة', phone: '0664445566', email: 'a.aouali@institution.ma' },
  { id: 'STF-2', ppr: '1593042', cin: 'PB259304', cnss: '187340112', contractType: 'قار', hireDate: '2022-09-01', fullName: 'ذة. فاطمة الزروالي', category: 'أستاذ', role: 'أستاذة التعليم الثانوي التأهيلي', subjectOrDept: 'اللغة العربية', degree: 'ماستر في اللسانيات العربية', address: 'شارع محمد الخامس، زاكورة', phone: '0666667788', email: 'f.zerouali@institution.ma' },
  { id: 'STF-3', ppr: '1624115', cin: 'JB362411', cnss: '176239004', contractType: 'بالساعات', hireDate: '2024-09-10', fullName: 'ذ. رشيد بوزيد', category: 'أستاذ', role: 'أستاذ التعليم الثانوي التأهيلي', subjectOrDept: 'الفيزياء والكيمياء', degree: 'ماستر في الفيزياء التطبيقية', address: 'تجزئة الأمل، لكتاوة', phone: '0668889900', email: 'r.bouzid@institution.ma' },
  { id: 'STF-4', ppr: '1398450', cin: 'PA139845', cnss: '165128901', contractType: 'قار', hireDate: '2020-09-01', fullName: 'ذ. لحسن أيت علي', category: 'إداري', role: 'المسؤول الإداري والمالي', subjectOrDept: 'المصالح الإدارية', degree: 'الإجازة في التدبير والمحاسبة', address: 'الحي الإداري، زاكورة', phone: '0663334455', email: 'l.aitali@institution.ma' },
  { id: 'STF-5', ppr: '1688321', cin: 'PA168832', cnss: '194017802', contractType: 'قار', hireDate: '2023-09-01', fullName: 'السيدة نادية الوزاني', category: 'إداري', role: 'ملحقة تربوية', subjectOrDept: 'الحراسة العامة للخارجية', degree: 'الإجازة في علم الاجتماع', address: 'حي المسيرة، زاكورة', phone: '0661987654', email: 'n.ouazzani@institution.ma' },
  { id: 'STF-6', ppr: '1754210', cin: 'PA175421', cnss: '153906703', contractType: 'قار', hireDate: '2023-10-01', fullName: 'السيد عبد الله أيت لحسن', category: 'سائق', role: 'سائق حافلة النقل المدرسي', subjectOrDept: 'النقل واللوجستيك', degree: 'رخصة السياقة المهنية D', address: 'دوار أولاد يوسف، لكتاوة', phone: '0667123456' },
  { id: 'STF-7', ppr: '1811402', cin: 'PB181140', cnss: '142805604', contractType: 'قار', hireDate: '2024-09-02', fullName: 'السيدة خديجة أوعزيز', category: 'مساعدة', role: 'مساعدة تقنية وإدارية', subjectOrDept: 'الكتابة والأرشيف', degree: 'دبلوم تقني متخصص في المكتبيات', address: 'مركز لكتاوة', phone: '0665432198', email: 'k.aouaziz@institution.ma' },
  { id: 'STF-8', ppr: '1799015', cin: 'PA179901', cnss: '131704505', contractType: 'مؤقت', hireDate: '2025-09-01', fullName: 'السيد سعيد المرابط', category: 'عون خدمة', role: 'عون حراسة ونظافة', subjectOrDept: 'المدخل الرئيسي والمرافق', address: 'مركز لكتاوة', phone: '0662348765' },
];

export const INITIAL_STAFF_ABSENCES: StaffAbsenceRecord[] = [
  {
    id: 'SABS-1',
    staffId: 'STF-2',
    staffName: 'ذة. فاطمة الزروالي',
    staffCategory: 'أستاذ',
    ppr: '1593042',
    role: 'أستاذة التعليم الثانوي التأهيلي - اللغة العربية',
    absenceType: 'إذن بالغياب',
    requestDate: '2026-11-12 08:40',
    startDate: '2026-11-12',
    expectedReturnDate: '2026-11-13',
    resumptionDate: '2026-11-13',
    daysCount: 1,
    reason: 'قضاء غرض إداري مستعجل بالمديرية الإقليمية',
    signedPaperReturned: true,
    permissionNumber: '041/2026',
    status: 'التحق بعمله',
  },
  {
    id: 'SABS-2',
    staffId: 'STF-6',
    staffName: 'السيد عبد الله أيت لحسن',
    staffCategory: 'سائق',
    ppr: '1754210',
    role: 'سائق سيارة المصلحة / النقل المدرسي',
    absenceType: 'إذن بالغياب',
    requestDate: '2026-11-17 09:15',
    startDate: '2026-11-18',
    expectedReturnDate: '2026-11-19',
    resumptionDate: '',
    daysCount: 1,
    reason: '',
    signedPaperReturned: false,
    permissionNumber: '042/2026',
    status: 'في انتظار التوقيع',
  },
  {
    id: 'SABS-3',
    staffId: 'STF-7',
    staffName: 'السيدة خديجة أوعزيز',
    staffCategory: 'مساعدة',
    ppr: '1811402',
    role: 'مساعدة تقنية وإدارية - الكتابة والأرشيف',
    absenceType: 'إخبار هاتفي',
    requestDate: '2026-11-17 08:10',
    phoneCallTime: '08:10',
    startDate: '2026-11-17',
    expectedReturnDate: '2026-11-18',
    resumptionDate: '',
    daysCount: 1,
    reason: 'اتصلت هاتفياً لإخبار المدير بظرف صحي عائلي طارئ',
    signedPaperReturned: false,
    permissionNumber: '043/2026',
    status: 'في انتظار التبرير',
  },
  {
    id: 'SABS-4',
    staffId: 'STF-3',
    staffName: 'ذ. رشيد بوزيد',
    staffCategory: 'أستاذ',
    ppr: '1624115',
    role: 'أستاذ التعليم الثانوي التأهيلي - الفيزياء والكيمياء',
    absenceType: 'غياب بدون إذن',
    requestDate: '2026-11-16 10:00',
    startDate: '2026-11-16',
    expectedReturnDate: '2026-11-17',
    resumptionDate: '',
    daysCount: 1,
    reason: 'تغيب عن الحصة الصباحية دون سابق إشعار أو إذن',
    signedPaperReturned: false,
    permissionNumber: '044/2026',
    status: 'في انتظار التبرير',
  },
];

export const INITIAL_SCHOOL_PROJECT: SchoolProjectData = {
  title: 'مؤسسة خصوصية رائدة في التميز الأكاديمي، اللغات، والابتكار التربوي',
  period: '2025 - 2028',
  vision:
    'ترسيخ نموذج مؤسسة تعليمية خصوصية متميزة تجمع بين التفوق الدراسي وإتقان اللغات الأجنبية والرقمنة، وتضمن المواكبة الفردية لكل متعلم(ة) في بيئة تربوية آمنة ومنفتحة، بشراكة وثيقة مع الأسر وفق القانون الإطار 51.17 والقانون 06.00.',
  diagnosisSummary:
    'نقاط القوة: بنيات تحتية وتجهيزات رقمية حديثة، طاقم تربوي وإداري متجانس، نسب نجاح عالية بالامتحانات الإشهادية، وخدمة نقل مدرسي منتظمة. التحديات المرصودة: تعميق التميز اللغوي (الفرنسية والإنجليزية)، مأسسة أنشطة الروبوتيك والبرمجة، تعزيز التواصل الرقمي الفوري مع أولياء الأمور، والتكوين المستمر للأساتذة في البيداغوجيات النشطة.',
  committeeMembers:
    'المؤسس / الممثل القانوني، المدير التربوي (رئيس اللجنة)، الحراس العامون للخارجية، منسقو المواد اللغوية والعلمية، مستشار التوجيه التربوي، وممثلو جمعية الآباء والأمهات.',
  qualityIndicators:
    'استطلاع رضا الأسر الفصلي (≥ 92%) · نسبة النجاح الإشهادي (100% مع ≥ 75% ميزات) · انخراط التلاميذ في الأندية والمشاريع (≥ 85%)',
  priorityTargets: [
    'الارتقاء بنسبة النجاح والميزات في الامتحانات الإشهادية وتعزيز التمكن من اللغات الأجنبية والرياضيات.',
    'إحداث وتنشيط نوادي الروبوتيك، البرمجة، الخطابة، والأنشطة الثقافية والرياضية الموازية.',
    'ضمان تتبع فردي يومي للمواظبة والتحصيل وإرساء قنوات تواصل رقمي منتظم وشفاف مع الأسر.',
    'تنفيذ برنامج التكوين المستمر للطاقم التربوي وتجويد معايير السلامة والنقل المدرسي والرقمنة.',
  ],
  activities: [
    {
      id: 'PEI-1',
      axis: 'التميز الأكاديمي واللغات والتفوق في الامتحانات',
      title: 'أكاديمية التفوق اللغوي والامتحانات التجريبية المكثفة للبكالوريا',
      objective: 'رفع نسب الميزات وتأهيل التلاميذ في اللغات والرياضيات والعلوم',
      responsible: 'المدير التربوي + منسقو المواد اللغوية والعلمية',
      timeline: 'أكتوبر 2026 - ماي 2027',
      budget: 14000,
      fundingSource: 'ميزانية المؤسسة (التمويل الذاتي)',
      indicator: 'بلوغ 100% نجاح و75% ميزة حسن وحسن جداً في الإشهادية',
      progress: 70,
      status: 'في طور الإنجاز',
    },
    {
      id: 'PEI-2',
      axis: 'التميز الأكاديمي واللغات والتفوق في الامتحانات',
      title: 'برنامج حصص التقوية الفردية والأولمبياد المدرسية للمتفوقين والمتعثرين',
      objective: 'مواكبة الفوارق الفردية داخل الفصول عبر مجموعات دعم صغيرة',
      responsible: 'اللجنة البيداغوجية + أساتذة المواد الأساسية',
      timeline: 'نوفمبر 2026 - أبريل 2027',
      budget: 6500,
      fundingSource: 'ميزانية المؤسسة (التمويل الذاتي)',
      indicator: 'تأطير 120 متعلماً أسبوعياً وتحسن المعدلات الفردية بـ +1.5 نقطة',
      progress: 55,
      status: 'في طور الإنجاز',
    },
    {
      id: 'PEI-3',
      axis: 'الحياة المدرسية، الابتكار، والأنشطة الموازية',
      title: 'مختبر الروبوتيك والبرمجة ونادي الإبداع الثقافي والرياضي',
      objective: 'تنمية مهارات القرن 21 والذكاء الاصطناعي والعمل الجماعي لدى التلاميذ',
      responsible: 'منسق الأندية الموازية + أستاذ المعلوميات',
      timeline: 'أكتوبر 2026 - يونيو 2027',
      budget: 18500,
      fundingSource: 'مساهمات الأنشطة الموازية / الآباء',
      indicator: 'مشاركة 200 تلميذ(ة) في 10 ورشات ومسابقات جهوية',
      progress: 60,
      status: 'في طور الإنجاز',
    },
    {
      id: 'PEI-4',
      axis: 'التتبع الفردي للمتعلم والتواصل الرقمي مع الأسر',
      title: 'بوابة التواصل الفوري مع الأولياء وخلية اليقظة للمواظبة اليومية',
      objective: 'إشعار فوري للأسرة عند كل غياب أو تأخر وتنظيم لقاءات فصلية فردية',
      responsible: 'الحراسة العامة للخارجية + كتابة الإدارة',
      timeline: 'طيلة الموسم الدراسي 2026/2027',
      budget: 4500,
      fundingSource: 'ميزانية المؤسسة (التمويل الذاتي)',
      indicator: 'معالجة 100% من حالات الغياب يومياً ورضا أسر يفوق 92%',
      progress: 85,
      status: 'في طور الإنجاز',
    },
    {
      id: 'PEI-5',
      axis: 'التتبع الفردي للمتعلم والتواصل الرقمي مع الأسر',
      title: 'أسبوع التوجيه الدراسي والجامعي وبناء المشروع الشخصي للتلميذ',
      objective: 'ربط التلاميذ بالمدارس العليا والمعاهد وتأطير الاختيارات الدراسية',
      responsible: 'مستشار التوجيه + الإدارة التربوية',
      timeline: 'فبراير - مارس 2027',
      budget: 5000,
      fundingSource: 'شراكات خارجية / مؤسسات داعمة',
      indicator: 'استقبال 6 مؤسسات عليا ومواكبة 100% من تلاميذ البكالوريا',
      progress: 25,
      status: 'مبرمج',
    },
    {
      id: 'PEI-6',
      axis: 'الحكامة الخاصة، التكوين المستمر، والسلامة والنقل',
      title: 'برنامج التكوين المستمر للأساتذة ومواكبة جودة وسلامة النقل المدرسي',
      objective: 'تطوير الممارسة الصفية وضمان المراقبة التقنية والتربوية لحافلات النقل',
      responsible: 'المؤسس + المدير التربوي + مسؤول اللوجستيك والنقل',
      timeline: 'سبتمبر 2026 - يناير 2027',
      budget: 12000,
      fundingSource: 'ميزانية المؤسسة (التمويل الذاتي)',
      indicator: 'إنجاز 4 دورات تكوينية للطاقم و100% التزام بدفتر تحملات النقل',
      progress: 100,
      status: 'منجز',
    },
  ],
};

export const INITIAL_SCHOOL_ACTIVITIES: SchoolActivity[] = [
  {
    id: 'ACT-001',
    date: '2026-11-06',
    activityType: 'ثقافي ووطني',
    occasion: 'ذكرى المسيرة الخضراء المظفرة',
    proposedActivities: 'إذاعة مدرسية خاصة، معرض صور ووثائق تاريخية، مسابقة في الرسم والإلقاء والخطابة',
    completionDate: '2026-11-06',
    sessionsCount: '3 حصص',
    supervisorTeacher: 'ذ. رشيد العلمي',
    participatingStudents: 'تلاميذ المستويات الإعدادية (نادي التربية على المواطنة والمسرح)',
    notes: 'تم النشاط بنجاح باهر مع انخراط متميز من المتعلمين واستحسان الآباء والأطر التربوية',
    createdAt: '2026-11-01',
  },
  {
    id: 'ACT-002',
    date: '2026-11-20',
    activityType: 'تربوي وأدبي',
    occasion: 'أسبوع القراءة وتحدي القراءة العربي',
    proposedActivities: 'ورشات تلخيص القصص، لقاء مفتوح حول رواية للناشئة، مسابقة بين الأقسام وتتويج الفائزين',
    completionDate: '2026-11-22',
    sessionsCount: '4 حصص',
    supervisorTeacher: 'ذة. فاطمة الزهراء البقالي',
    participatingStudents: '35 تلميذاً وتلميذة من مختلف المستويات الدراسية',
    notes: 'تفاعل نوعي في ورشات التلخيص، تم توزيع شواهد تقديرية وجوائز كتب على المتفوقين',
    createdAt: '2026-11-15',
  },
  {
    id: 'ACT-003',
    date: '2027-02-18',
    activityType: 'توعوي وبيئي',
    occasion: 'اليوم الوطني للسلامة الطرقية',
    proposedActivities: 'ورشة تطبيقية في ساحة المؤسسة لمحاكاة إشارات المرور، شريط وثائقي، مسابقة في قانون السير',
    completionDate: '2027-02-18',
    sessionsCount: 'حصتان',
    supervisorTeacher: 'ذ. حميد الوردي',
    participatingStudents: 'تلاميذ السنة الأولى والثانية إعدادي',
    notes: 'تم التنسيق مع مصالح الوقاية المدنية وتقديم إرشادات عملية للأطفال ومستعملي النقل المدرسي',
    createdAt: '2027-02-10',
  },
];

export const INITIAL_PEDAGOGICAL_TRACKING: StudentPedagogicalTracking[] = [
  {
    id: 'TRK-001',
    studentId: 'STU-001',
    studentName: 'ياسين الفاسي',
    studentMassar: 'G134829105',
    className: '3AC-1',
    academicYear: '2026/2027',
    diagnosticResults: [
      {
        subject: 'اللغة العربية',
        masteryLevel: 'متحكم',
        score: 16.5,
        difficulties: 'تمكن جيد من القواعد الإملائية والتعبير الكتابي',
        remedialPlan: 'أنشطة إثرائية وتكليفه بتقديم عروض صفية',
      },
      {
        subject: 'الرياضيات',
        masteryLevel: 'غير متحكم',
        score: 8.5,
        difficulties: 'صعوبة في الحساب المثلثي وتبسيط التعابير الجبرية والجذور المربعة',
        remedialPlan: 'إدراجه ضمن فوج الدعم الاستباقي المؤسساتي في الرياضيات',
      },
      {
        subject: 'الفرنسية',
        masteryLevel: 'في طور التحكم',
        score: 11,
        difficulties: 'بطء نسبي في الفهم القرائي وتراكيب الجمل المركبة',
        remedialPlan: 'تمارين معجمية مكثفة وقراءة نصوص قصيرة موجزة',
      },
      {
        subject: 'العلوم الفيزيائية',
        masteryLevel: 'متحكم',
        score: 14.5,
        difficulties: 'استيعاب جيد للمفاهيم الفيزيائية والتفاعلات الكيميائية',
        remedialPlan: 'مواكبة عادية مع تعزيز حل المسائل',
      },
    ],
    continuousAssessments: [
      {
        subject: 'اللغة العربية',
        exam1: 16,
        exam2: 17,
        exam3: 16.5,
        exam4: 17.5,
        status: 'متمكن',
        supportSessionsCount: 0,
        supportSessionsNotes: 'مستوى متميز ولا يحتاج دعماً إضافياً',
      },
      {
        subject: 'الرياضيات',
        exam1: 9.5,
        exam2: 11.5,
        exam3: 13,
        exam4: 14,
        status: 'غير متمكن',
        supportSessionsCount: 4,
        supportSessionsNotes: 'تحسن ملموس بعد الاستفادة من 4 حصص دعم مؤسساتي أسبوعية',
      },
      {
        subject: 'الفرنسية',
        exam1: 10.5,
        exam2: 12,
        exam3: 12.5,
        exam4: 13,
        status: 'في طور التمكن',
        supportSessionsCount: 2,
        supportSessionsNotes: 'تطور تدريجي في نتائج التعبير والإنشاء بعد حصتي دعم',
      },
      {
        subject: 'العلوم الفيزيائية',
        exam1: 14,
        exam2: 15,
        exam3: 14.5,
        exam4: 15.5,
        status: 'متمكن',
        supportSessionsCount: 0,
        supportSessionsNotes: 'أداء منتظم وتحكم سليم في التجارب',
      },
    ],
    supportSessions: [
      {
        id: 'SES-01',
        subject: 'الرياضيات',
        date: '2026-10-15',
        sessionCount: 1,
        teacherName: 'ذ. عبد الرحيم بنعلي',
        supportType: 'دعم مؤسساتي',
        outcome: 'في طور التحسن',
        notes: 'مراجعة المتطابقات الهامة والحساب العددي',
      },
      {
        id: 'SES-02',
        subject: 'الرياضيات',
        date: '2026-10-22',
        sessionCount: 1,
        teacherName: 'ذ. عبد الرحيم بنعلي',
        supportType: 'دعم مؤسساتي',
        outcome: 'تحسن ملحوظ',
        notes: 'حل تمارين تطبيقية حول مبرهنة طاليس وحساب المثلثات',
      },
      {
        id: 'SES-03',
        subject: 'الفرنسية',
        date: '2026-11-05',
        sessionCount: 1,
        teacherName: 'ذة. خديجة أمزيان',
        supportType: 'دعم مدمج',
        outcome: 'تحسن ملحوظ',
        notes: 'معالجة أخطاء الصرف والتحويل في أزمنة الماضي',
      },
    ],
    generalObservations: 'تلميذ مواظب يبدي رغبة واضحة في التحسن، استفاد إيجابياً من حصص الدعم في الرياضيات.',
    updatedAt: '2026-11-20',
  },
];
