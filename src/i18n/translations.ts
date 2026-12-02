export type Language = 'ar' | 'fr';

export interface Translations {
  // App Header & Meta
  appTitle: string;
  settings: string;
  switchLanguage: string;
  manageLicense: string;
  licenseExpiredBanner: string;
  licenseInactiveBanner: string;
  activeVersionLabel: string;
  activationTitle: string;
  activationSubtitle: string;
  activationCodePlaceholder: string;
  activateButton: string;
  pasteCode: string;
  importLicFile: string;
  activationSuccess: string;
  hardwareIdLabel: string;
  copyHwid: string;
  contactSupport: string;
  activating: string;
  enterValidCode: string;

  // School Info Form
  academy: string;
  directorate: string;
  institution: string;
  academicYear: string;
  today: string;
  clickToEdit: string;
  schoolInfoUpdated: string;

  // Hero Section
  massarImportTitle1: string;
  massarImportTitle2: string;
  loadedClassesCount: string;
  totalStudentsCount: string;
  otherApps: string;

  // Right Sidebar (10 buttons)
  studentSearch: string;
  pedagogicalTracking: string;
  staffSearch: string;
  fileSorting: string;
  studentStats: string;
  absenceStats: string;
  fileRequests: string;
  fileTransfers: string;
  staffAbsence: string;
  conductScore: string;
  massarCodesPrint: string;

  // Left Sidebar (11 buttons)
  annualCalendar: string;
  weeklyAbsence: string;
  midweekAbsence: string;
  monthlyAbsence: string;
  parentContactLog: string;
  entryPermission: string;
  educationalClubs: string;
  schoolActivities: string;
  schoolCouncils: string;
  schoolProject: string;
  examGrading: string;
  printN4Sheet: string;
  homeworkTracking: string;

  // Common Actions
  print: string;
  pdfExport: string;
  backToDashboard: string;
  close: string;
  save: string;
  cancel: string;
  confirm: string;
  delete: string;
  edit: string;
  add: string;
  search: string;
  filter: string;
  all: string;
  exportExcel: string;
  importExcel: string;
  actions: string;
  status: string;
  date: string;
  notes: string;
  success: string;
  error: string;
  loading: string;
  searchPlaceholder: string;
  allClasses: string;
  allStatuses: string;
  results: string;

  // Student Fields
  massarCode: string;
  fullName: string;
  lastName: string;
  firstName: string;
  className: string;
  level: string;
  fileNumber: string;
  shelfCode: string;
  birthDate: string;
  birthPlace: string;
  gender: string;
  guardian: string;
  guardianPhone: string;
  absenceHours: string;
  conductScoreLabel: string;
  examScoreLabel: string;
  ccScoreLabel: string;
  n4ScoreLabel: string;

  // Situations & Values
  enrolled: string;
  newcomer: string;
  transferred: string;
  dropout: string;
  male: string;
  female: string;
  yes: string;
  no: string;

  // Staff & Academic
  staffMember: string;
  subject: string;
  teacher: string;
  semester: string;
  semester1: string;
  semester2: string;
  reason: string;
  time: string;
  quickEntryTicket: string;

  // Print Preview Modal
  printPreviewTitle: string;
  printPreviewSubtitle: string;
  portrait: string;
  landscape: string;
  directPrint: string;
  systemReaderPrint: string;
  exportToPdf: string;
  generatingPdf: string;
  printSuccessNotice: string;
  pdfSavedNotice: string;

  // Settings Tabs
  tabInstitution: string;
  tabStaff: string;
  tabRules: string;
  tabBackup: string;
  tabSecurity: string;
}

export const translations: Record<Language, Translations> = {
  ar: {
    // App Header & Meta
    appTitle: 'الإدارة التربوية',
    settings: 'الإعدادات',
    switchLanguage: 'النسخة الفرنسية (Version Française)',
    manageLicense: 'إدارة وتفعيل الترخيص',
    licenseExpiredBanner: 'انتهت الفترة التجريبية (7 أيام). التطبيق الآن في وضع القراءة والمعاينة؛ لحفظ التعديلات يرجى إدخال ترخيص رسمي.',
    licenseInactiveBanner: 'الترخيص غير نشط. البيانات متاحة للعرض، ولن تُحفظ التعديلات. يمكن استيراد ملف تفعيل أو تجديد من الإعدادات.',
    activeVersionLabel: 'النسخة العربية',
    activationTitle: 'تفعيل برنامج الإدارة التربوية',
    activationSubtitle: 'يرجى إدخال كود التفعيل لتشغيل البرنامج وتفعيل كافة الصلاحيات على هذا الجهاز.',
    activationCodePlaceholder: 'EDU-M-XXXX-XXXX-XXXX-XXXX-XXXX',
    activateButton: 'تفعيل البرنامج',
    pasteCode: 'لصق الكود',
    importLicFile: 'أو استيراد ملف ترخيص (.lic)',
    activationSuccess: 'تم تفعيل البرنامج بنجاح!',
    hardwareIdLabel: 'معرّف هذا الجهاز:',
    copyHwid: 'نسخ',
    contactSupport: 'للحصول على كود التفعيل أو تجديد الاشتراك، اتصل بالمطوّر.',
    activating: 'جاري التحقق والتفعيل...',
    enterValidCode: 'يرجى إدخال كود التفعيل أولاً.',

    // School Info Form
    academy: 'الأكاديمية :',
    directorate: 'المديرية :',
    institution: 'المؤسسة :',
    academicYear: 'الموسم الدراسي :',
    today: 'اليوم :',
    clickToEdit: 'انقر للتعديل',
    schoolInfoUpdated: 'تم تحديث بيانات المؤسسة وحفظها تلقائياً',

    // Hero Section
    massarImportTitle1: 'تحميل لوائح',
    massarImportTitle2: 'تلاميذ مسار',
    loadedClassesCount: 'عدد الأقسام المحملة إلى التطبيق هو :',
    totalStudentsCount: 'مجموع تلاميذ المؤسسة هو :',
    otherApps: 'تطبيقات أخرى :',

    // Right Sidebar
    studentSearch: 'البحث عن التلاميذ',
    pedagogicalTracking: 'التتبع التربوي للتلميذ',
    staffSearch: 'البحث عن موظف',
    fileSorting: 'ترتيب ملفات التلاميذ',
    studentStats: 'إحصاء التلاميذ',
    absenceStats: 'إحصاء غياب التلاميذ',
    fileRequests: 'طلب ملفات مدرسية',
    fileTransfers: 'إرسال ملفات مدرسية',
    staffAbsence: 'ضبط غياب الموظفين',
    conductScore: 'المواظبة والسلوك',
    massarCodesPrint: 'طباعة كود مسار للتلاميذ',

    // Left Sidebar
    annualCalendar: 'اليومية السنوية',
    weeklyAbsence: 'ورقة الغياب الأسبوعية',
    midweekAbsence: 'ورقة غياب نصف الأسبوعية',
    monthlyAbsence: 'السجل الشهري للغياب',
    parentContactLog: 'سجل الاتصال بأولياء الأمور',
    entryPermission: 'ورقة السماح بالدخول',
    educationalClubs: 'الأندية التربوية',
    schoolActivities: 'الأنشطة التربوية والثقافية',
    schoolCouncils: 'مجالس المؤسسة',
    schoolProject: 'مشروع المؤسسة',
    examGrading: 'ورقة تنقيط الامتحان',
    printN4Sheet: 'طباعة ورقة التنقيط N4',
    homeworkTracking: 'سجل تتبع تسليم الفروض',

    // Common Actions
    print: 'طباعة',
    pdfExport: 'PDF',
    backToDashboard: 'العودة للوحة',
    close: 'إغلاق',
    save: 'حفظ',
    cancel: 'إلغاء',
    confirm: 'تأكيد',
    delete: 'حذف',
    edit: 'تعديل',
    add: 'إضافة',
    search: 'بحث',
    filter: 'تصفية',
    all: 'الكل',
    exportExcel: 'تصدير إكسيل',
    importExcel: 'استيراد إكسيل',
    actions: 'إجراءات',
    status: 'الحالة',
    date: 'التاريخ',
    notes: 'ملاحظات',
    success: 'تم بنجاح',
    error: 'حدث خطأ',
    loading: 'جاري التحميل...',
    searchPlaceholder: 'ابحث بالاسم، النسب، رقم مسار، رقم الملف، أو الهاتف...',
    allClasses: 'جميع الأقسام',
    allStatuses: 'جميع الوضعيات',
    results: 'النتائج',

    // Student Fields
    massarCode: 'رقم مسار',
    fullName: 'الاسم الكامل',
    lastName: 'النسب',
    firstName: 'الاسم الشخصي',
    className: 'القسم',
    level: 'المستوى',
    fileNumber: 'رقم الملف',
    shelfCode: 'رمز الرف',
    birthDate: 'تاريخ الازدياد',
    birthPlace: 'مكان الازدياد',
    gender: 'الجنس',
    guardian: 'ولي الأمر',
    guardianPhone: 'هاتف ولي الأمر',
    absenceHours: 'الغياب (س)',
    conductScoreLabel: 'المواظبة',
    examScoreLabel: 'الامتحان',
    ccScoreLabel: 'المراقبة المستمرة',
    n4ScoreLabel: 'نقطة N4',

    // Situations & Values
    enrolled: 'متمدرس',
    newcomer: 'وافد',
    transferred: 'مغادر',
    dropout: 'منقطع',
    male: 'ذكر',
    female: 'أنثى',
    yes: 'نعم',
    no: 'لا',

    // Staff & Academic
    staffMember: 'الموظف',
    subject: 'المادة',
    teacher: 'الأستاذ',
    semester: 'الأسدوس',
    semester1: 'الأسدوس الأول',
    semester2: 'الأسدوس الثاني',
    reason: 'السبب',
    time: 'الساعة',
    quickEntryTicket: 'ورقة دخول سريعة',

    // Print Preview Modal
    printPreviewTitle: 'شاشة معاينة الطباعة',
    printPreviewSubtitle: 'معاينة الورقة كاملة قبل الطباعة المباشرة أو إنشاء ملف PDF',
    portrait: 'عمودي (A4 Portrait)',
    landscape: 'أفقي (A4 Landscape)',
    directPrint: 'طباعة عبر الطابعة',
    systemReaderPrint: 'معاينة وطباعة (قارئ النظام)',
    exportToPdf: 'تصدير PDF',
    generatingPdf: 'جاري المعالجة...',
    printSuccessNotice: 'تم إرسال أمر الطباعة بنجاح.',
    pdfSavedNotice: 'تم حفظ وثيقة PDF بنجاح.',

    // Settings Tabs
    tabInstitution: 'المؤسسة',
    tabStaff: 'الموظفون',
    tabRules: 'القواعد والإعدادات',
    tabBackup: 'النسخ الاحتياطي',
    tabSecurity: 'المستخدمون',
  },

  fr: {
    // App Header & Meta
    appTitle: "Administration Pédagogique",
    settings: 'Paramètres',
    switchLanguage: 'النسخة العربية (Version Arabe)',
    manageLicense: 'Gestion & Activation',
    licenseExpiredBanner: "La période d'essai (7 jours) est expirée. L'application est en mode lecture seule. Veuillez activer la licence.",
    licenseInactiveBanner: 'Licence inactive. Les données sont en mode lecture seule. Veuillez activer la licence depuis les paramètres.',
    activeVersionLabel: 'Version Française',
    activationTitle: "Activation de l'Administration Pédagogique",
    activationSubtitle: "Veuillez saisir votre code d'activation pour démarrer l'application sur cet appareil.",
    activationCodePlaceholder: 'EDU-M-XXXX-XXXX-XXXX-XXXX-XXXX',
    activateButton: "Activer l'application",
    pasteCode: 'Coller le code',
    importLicFile: 'Ou importer un fichier de licence (.lic)',
    activationSuccess: 'Application activée avec succès !',
    hardwareIdLabel: 'Identifiant de cet appareil :',
    copyHwid: 'Copier',
    contactSupport: "Pour obtenir un code d'activation ou renouveler votre abonnement, contactez le développeur.",
    activating: 'Vérification et activation en cours...',
    enterValidCode: "Veuillez d'abord saisir le code d'activation.",

    // School Info Form
    academy: 'Académie :',
    directorate: 'Direction :',
    institution: 'Établissement :',
    academicYear: 'Année scolaire :',
    today: 'Date :',
    clickToEdit: 'Cliquer pour modifier',
    schoolInfoUpdated: "Informations de l'établissement mises à jour et enregistrées",

    // Hero Section
    massarImportTitle1: 'Charger les listes',
    massarImportTitle2: 'élèves Massar',
    loadedClassesCount: "Nombre de classes chargées dans l'application :",
    totalStudentsCount: "Effectif total des élèves de l'établissement :",
    otherApps: 'Autres applications :',

    // Right Sidebar
    studentSearch: 'Recherche des élèves',
    pedagogicalTracking: 'Suivi pédagogique élève',
    staffSearch: 'Recherche du personnel',
    fileSorting: 'Classement des dossiers élèves',
    studentStats: 'Statistiques des élèves',
    absenceStats: 'Statistiques des absences',
    fileRequests: 'Demandes de dossiers scolaires',
    fileTransfers: 'Envois de dossiers scolaires',
    staffAbsence: 'Absences du personnel',
    conductScore: 'Assiduité et comportement',
    massarCodesPrint: 'Impression codes Massar',

    // Left Sidebar
    annualCalendar: 'Calendrier annuel',
    weeklyAbsence: "Fiche d'absence hebdomadaire",
    midweekAbsence: "Fiche d'absence bi-hebdo",
    monthlyAbsence: 'Registre mensuel des absences',
    parentContactLog: 'Registre des appels tuteurs',
    entryPermission: "Billet d'entrée",
    educationalClubs: 'Clubs éducatifs',
    schoolActivities: 'Activités éducatives & cult.',
    schoolCouncils: "Conseils d'établissement",
    schoolProject: "Projet d'établissement",
    examGrading: "Fiche de notation d'examen",
    printN4Sheet: 'Fiche de notation N4',
    homeworkTracking: 'Suivi de remise des devoirs',

    // Common Actions
    print: 'Imprimer',
    pdfExport: 'PDF',
    backToDashboard: 'Retour au tableau',
    close: 'Fermer',
    save: 'Enregistrer',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    delete: 'Supprimer',
    edit: 'Modifier',
    add: 'Ajouter',
    search: 'Rechercher',
    filter: 'Filtrer',
    all: 'Tous',
    exportExcel: 'Exporter Excel',
    importExcel: 'Importer Excel',
    actions: 'Actions',
    status: 'Statut',
    date: 'Date',
    notes: 'Observations',
    success: 'Opération réussie',
    error: 'Une erreur est survenue',
    loading: 'Chargement en cours...',
    searchPlaceholder: 'Rechercher par nom, prénom, code Massar, n° dossier ou tél...',
    allClasses: 'Toutes les classes',
    allStatuses: 'Toutes les situations',
    results: 'Résultats',

    // Student Fields
    massarCode: 'Code Massar',
    fullName: 'Nom et Prénom',
    lastName: 'Nom',
    firstName: 'Prénom',
    className: 'Classe',
    level: 'Niveau',
    fileNumber: 'N° Dossier',
    shelfCode: 'Étagère',
    birthDate: 'Date de naissance',
    birthPlace: 'Lieu de naissance',
    gender: 'Genre',
    guardian: 'Tuteur légal',
    guardianPhone: 'Tél. Tuteur',
    absenceHours: 'Absence (h)',
    conductScoreLabel: 'Assiduité',
    examScoreLabel: 'Examen',
    ccScoreLabel: 'Contrôle continu',
    n4ScoreLabel: 'Note N4',

    // Situations & Values
    enrolled: 'Inscrit',
    newcomer: 'Arrivé',
    transferred: 'Transféré',
    dropout: 'Abandonné',
    male: 'Masculin',
    female: 'Féminin',
    yes: 'Oui',
    no: 'Non',

    // Staff & Academic
    staffMember: 'Personnel',
    subject: 'Matière',
    teacher: 'Professeur',
    semester: 'Semestre',
    semester1: '1er Semestre',
    semester2: '2ème Semestre',
    reason: 'Motif',
    time: 'Heure',
    quickEntryTicket: "Billet d'entrée rapide",

    // Print Preview Modal
    printPreviewTitle: 'Aperçu avant impression',
    printPreviewSubtitle: 'Visualisation complète du document avant impression ou export PDF',
    portrait: 'Portrait (A4)',
    landscape: 'Paysage (A4)',
    directPrint: 'Impression directe',
    systemReaderPrint: 'Aperçu & Impression (Lecteur système)',
    exportToPdf: 'Exporter en PDF',
    generatingPdf: 'Traitement en cours...',
    printSuccessNotice: "Ordre d'impression envoyé avec succès.",
    pdfSavedNotice: 'Document PDF enregistré avec succès.',

    // Settings Tabs
    tabInstitution: 'Établissement',
    tabStaff: 'Personnel',
    tabRules: 'Règles & Options',
    tabBackup: 'Sauvegardes',
    tabSecurity: 'Utilisateurs',
  },
};
