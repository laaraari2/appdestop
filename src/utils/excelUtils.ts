import * as XLSX from 'xlsx';
import type {
  HomeworkTrackingItem,
  MonthlyAbsenceEntry,
  SchoolInfo,
  StaffCategory,
  StaffMember,
  Student,
} from '../types/school';

export function exportRowsToExcel(
  rows: Record<string, string | number | boolean>[],
  sheetName: string,
  fileName: string
): void {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  if (!workbook.Workbook) workbook.Workbook = {};
  workbook.Workbook.Views = [{ RTL: true }];
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}

export function downloadMassarTemplate(): void {
  const sampleRows = [
    {
      'رقم مسار': 'D135900001',
      'النسب': 'الإدريسي',
      'الاسم': 'يوسف',
      'القسم': 'جذع مشترك علوم 1',
      'المستوى': 'الجذع المشترك',
      'تاريخ الازدياد': '2010-04-12',
      'الجنس': 'ذكر',
      'اسم ولي الأمر': 'محمد الإدريسي',
      'هاتف ولي الأمر': '0661234567',
    },
    {
      'رقم مسار': 'D135900002',
      'النسب': 'أيت لحسن',
      'الاسم': 'سلمى',
      'القسم': 'الثالثة إعدادي 1',
      'المستوى': 'الثالثة إعدادي',
      'تاريخ الازدياد': '2011-08-21',
      'الجنس': 'أنثى',
      'اسم ولي الأمر': 'الحسين أيت لحسن',
      'هاتف ولي الأمر': '0662345678',
    },
  ];
  exportRowsToExcel(sampleRows, 'لوائح_مسار', 'نموذج_لائحة_تلاميذ_مسار.xlsx');
}

export function downloadStaffTemplate(category: StaffCategory = 'أستاذ'): void {
  let sampleRows: Record<string, string | number | boolean>[] = [];
  let sheetName = 'لائحة_الموظفين';
  let fileName = 'نموذج_لائحة_الموظفين.xlsx';

  if (category === 'إداري') {
    sheetName = 'لائحة_الإداريين';
    fileName = 'نموذج_لائحة_الإداريين.xlsx';
    sampleRows = [
      {
        'اسم الموظف': 'السيد محمد الناصري',
        'الفئة': 'إداري',
        'المهمة الإدارية': 'حارس عام للخارجية',
        'الشهادة المحصل عليها': 'ماستر في التسيير الإداري والتربوي',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2019-09-01',
        'رقم التأجير': '1293845',
        'رقم البطاقة الوطنية (CIN)': 'BK234567',
        'رقم الضمان الاجتماعي (CNSS)': '123456789',
        'الهاتف': '0661122334',
        'الإيميل': 'm.nassiri@ecole.ma',
        'العنوان': 'شارع الحسن الثاني، عمارة 4، شقة 2',
      },
      {
        'اسم الموظف': 'السيدة مريم التازي',
        'الفئة': 'إداري',
        'المهمة الإدارية': 'مسيرة المصالح المادية والمالية (مقتصدة)',
        'الشهادة المحصل عليها': 'إجازة في العلوم الاقتصادية والتدبير',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2021-09-01',
        'رقم التأجير': '1589420',
        'رقم البطاقة الوطنية (CIN)': 'CD987654',
        'رقم الضمان الاجتماعي (CNSS)': '234567890',
        'الهاتف': '0662233445',
        'الإيميل': 'm.tazi@ecole.ma',
        'العنوان': 'حي السلام، إقامة الأمل، رقم 18',
      },
      {
        'اسم الموظف': 'السيد رشيد بنجلون',
        'الفئة': 'إداري',
        'المهمة الإدارية': 'كاتب إداري / مسير شؤون التلاميذ ومسار',
        'الشهادة المحصل عليها': 'تقني متخصص في تدبير المقاولات والإعلاميات',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2022-09-01',
        'رقم التأجير': '1792341',
        'رقم البطاقة الوطنية (CIN)': 'AA112233',
        'رقم الضمان الاجتماعي (CNSS)': '345678901',
        'الهاتف': '0663344556',
        'الإيميل': 'r.benjelloun@ecole.ma',
        'العنوان': 'تجزئة الوفاق، زنقة القدس رقم 7',
      },
    ];
  } else if (category === 'سائق') {
    sheetName = 'لائحة_السائقين';
    fileName = 'نموذج_لائحة_السائقين.xlsx';
    sampleRows = [
      {
        'اسم السائق': 'السيد حسن المرابط',
        'الفئة': 'سائق',
        'المهمة / خط السير': 'سائق حافلة مدرسية (خط حي السلام والنرجس)',
        'رخصة السياقة': 'صنف D (نقل المسافرين) - رقم 08/123456',
        'رقم البطاقة الوطنية (CIN)': 'C890123',
        'رقم الضمان الاجتماعي (CNSS)': '234567890',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2020-09-01',
        'الهاتف': '0665556677',
        'العنوان': 'حي السلام، زنقة 10، رقم 5',
      },
      {
        'اسم السائق': 'السيد إبراهيم بنعلي',
        'الفئة': 'سائق',
        'المهمة / خط السير': 'سائق حافلة مدرسية (خط المركز وتجزئة الأمل)',
        'رخصة السياقة': 'صنف D - رقم 12/654321',
        'رقم البطاقة الوطنية (CIN)': 'PA765432',
        'رقم الضمان الاجتماعي (CNSS)': '345678901',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2022-09-01',
        'الهاتف': '0667788990',
        'العنوان': 'درب مولاي علي، زنقة الورد رقم 12',
      },
    ];
  } else if (category === 'مساعدة') {
    sheetName = 'لائحة_المساعدات';
    fileName = 'نموذج_لائحة_المساعدات.xlsx';
    sampleRows = [
      {
        'اسم المساعدة': 'السيدة حليمة الوردي',
        'الفئة': 'مساعدة',
        'المهمة / القسم المكلفة به': 'مرافقة النقل المدرسي (حافلة رقم 1)',
        'الشهادة / التكوين': 'شهادة الإسعافات الأولية والتأطير التربوي',
        'رقم البطاقة الوطنية (CIN)': 'BJ654321',
        'رقم الضمان الاجتماعي (CNSS)': '345678901',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2022-09-01',
        'الهاتف': '0671234567',
        'العنوان': 'حي الوفاق، زنقة الأمل رقم 22',
      },
      {
        'اسم المساعدة': 'السيدة نادية العمراني',
        'الفئة': 'مساعدة',
        'المهمة / القسم المكلفة به': 'مساعدة مربية التعليم الأولي (الروض)',
        'الشهادة / التكوين': 'دبلوم مربية التعليم الأولي',
        'رقم البطاقة الوطنية (CIN)': 'PA887766',
        'رقم الضمان الاجتماعي (CNSS)': '456789012',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2023-09-01',
        'الهاتف': '0672345678',
        'العنوان': 'حي الفرح، شارع المقاومة رقم 45',
      },
    ];
  } else if (category === 'عون خدمة') {
    sheetName = 'لائحة_الأعوان';
    fileName = 'نموذج_لائحة_الأعوان.xlsx';
    sampleRows = [
      {
        'اسم العون': 'السيد عبد القادر الصالحي',
        'الفئة': 'عون خدمة',
        'المهمة': 'حارس أمن مدرسي (الفترة النهارية)',
        'الشهادة / التكوين': 'تكوين في السلامة والأمن المدرسي',
        'رقم البطاقة الوطنية (CIN)': 'BL987654',
        'رقم الضمان الاجتماعي (CNSS)': '456789012',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2021-09-01',
        'الهاتف': '0669988776',
        'العنوان': 'حي القدس، زنقة 12، رقم 3',
      },
      {
        'اسم العون': 'السيد بوشعيب الرامي',
        'الفئة': 'عون خدمة',
        'المهمة': 'عون نظافة وصيانة عامة ومساحات خضراء',
        'الشهادة / التكوين': 'تأهيل مهني في الصيانة والترصيص',
        'رقم البطاقة الوطنية (CIN)': 'PB543210',
        'رقم الضمان الاجتماعي (CNSS)': '567890123',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2020-09-01',
        'الهاتف': '0668877665',
        'العنوان': 'حي النهضة، قرب المسجد العتيق رقم 8',
      },
    ];
  } else {
    // الأستاذ
    sheetName = 'لائحة_الأساتذة';
    fileName = 'نموذج_لائحة_الأساتذة.xlsx';
    sampleRows = [
      {
        'اسم الأستاذ': 'ذ. عبد العزيز أوعلي',
        'الفئة': 'أستاذ',
        'المادة المدرسة': 'الرياضيات',
        'الشهادة المحصل عليها': 'الإجازة في العلوم الرياضية + شهادة التأهيل التربوي',
        'قار / غير قار': 'قار',
        'تاريخ الالتحاق بالمؤسسة': '2021-09-01',
        'رقم التأجير / رقم البطاقة الوطنية': '1482910 / PA148291',
        'العنوان': 'حي النهضة، زنقة المسيرة رقم 14، زاكورة',
        'الهاتف': '0664445566',
        'الإيميل': 'a.aouali@ecole-privee.ma',
      },
      {
        'اسم الأستاذ': 'ذة. فاطمة الزروالي',
        'الفئة': 'أستاذ',
        'المادة المدرسة': 'اللغة العربية',
        'الشهادة المحصل عليها': 'ماستر في الآداب واللسانيات العربية',
        'قار / غير قار': 'غير قار',
        'تاريخ الالتحاق بالمؤسسة': '2022-09-01',
        'رقم التأجير / رقم البطاقة الوطنية': 'PB259304',
        'العنوان': 'تجزئة الأمل، شارع الحسن الثاني رقم 8، زاكورة',
        'الهاتف': '0666667788',
        'الإيميل': 'f.zerouali@ecole-privee.ma',
      },
    ];
  }

  exportRowsToExcel(sampleRows, sheetName, fileName);
}

export function exportStaffToExcel(staffMembers: StaffMember[], category?: StaffCategory): void {
  const targetCategory =
    category ||
    (staffMembers.length > 0 && staffMembers.every((s) => s.category === staffMembers[0].category)
      ? staffMembers[0].category
      : undefined);

  let sheetName = 'لائحة_الموظفين';
  let fileName = 'لائحة_الموظفين.xlsx';
  let nameHeader = 'الاسم الكامل';
  let roleHeader = 'المهمة / المادة';
  let degreeHeader = 'الشهادة / التكوين';

  if (targetCategory === 'إداري') {
    sheetName = 'لائحة_الإداريين';
    fileName = 'لائحة_الأطر_الإدارية.xlsx';
    nameHeader = 'اسم الموظف(ة)';
    roleHeader = 'المهمة الإدارية';
    degreeHeader = 'الشهادة المحصل عليها';
  } else if (targetCategory === 'سائق') {
    sheetName = 'لائحة_السائقين';
    fileName = 'لائحة_السائقين.xlsx';
    nameHeader = 'اسم السائق';
    roleHeader = 'المهمة / خط السير';
    degreeHeader = 'رخصة السياقة وصنفها';
  } else if (targetCategory === 'مساعدة') {
    sheetName = 'لائحة_المساعدات';
    fileName = 'لائحة_المساعدات.xlsx';
    nameHeader = 'اسم المساعدة';
    roleHeader = 'المهمة / القسم المكلفة به';
    degreeHeader = 'الشهادة / التكوين';
  } else if (targetCategory === 'عون خدمة') {
    sheetName = 'لائحة_الأعوان';
    fileName = 'لائحة_أعوان_الخدمة.xlsx';
    nameHeader = 'اسم العون';
    roleHeader = 'المهمة';
    degreeHeader = 'التأهيل / التكوين';
  } else if (targetCategory === 'أستاذ') {
    sheetName = 'لائحة_الأساتذة';
    fileName = 'لائحة_هيئة_التدريس.xlsx';
    nameHeader = 'اسم الأستاذ(ة)';
    roleHeader = 'المادة المدرسة';
    degreeHeader = 'الشهادة المحصل عليها';
  }

  const rows = staffMembers.map((st) => {
    const idParts = [st.ppr, st.cin].filter(
      (v, idx, arr) => Boolean(v) && arr.indexOf(v) === idx
    );
    const isPprCat = st.category === 'أستاذ' || st.category === 'إداري';
    const rowObj: Record<string, string | number | boolean> = {
      [nameHeader]: st.fullName,
      'الفئة': st.category,
      [roleHeader]: st.subjectOrDept,
      [degreeHeader]: st.degree || '',
      'قار / غير قار': st.contractType || 'قار',
      'تاريخ الالتحاق بالمؤسسة': st.hireDate || '',
    };
    if (isPprCat) {
      rowObj['رقم التأجير / رقم البطاقة الوطنية'] = idParts.join(' / ');
      if (st.cnss) rowObj['رقم الضمان الاجتماعي (CNSS)'] = st.cnss;
    } else {
      rowObj['رقم البطاقة الوطنية (CIN)'] = st.cin || '';
      rowObj['رقم الضمان الاجتماعي (CNSS)'] = st.cnss || '';
    }
    rowObj['الهاتف'] = st.phone;
    if (st.email) rowObj['الإيميل'] = st.email;
    if (st.address) rowObj['العنوان'] = st.address;
    return rowObj;
  });
  exportRowsToExcel(rows, sheetName, fileName);
}

export function resizeStaffPhotoFile(file: File, maxSize = 160): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, maxSize, maxSize);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function inferLevelFromClass(className: string): string {
  const c = className.toLowerCase();
  if (c.includes('ثانية باك') || c.includes('2باك') || c.includes('2bac')) {
    return 'الثانية بكالوريا';
  }
  if (c.includes('أولى باك') || c.includes('1باك') || c.includes('1bac')) {
    return 'الأولى بكالوريا';
  }
  if (c.includes('جذع') || c.includes('tc')) {
    return 'الجذع المشترك';
  }
  if (c.includes('ثالثة إعدادي') || c.includes('3apic') || c.includes('3ac') || c.includes('3/')) {
    return 'الثالثة إعدادي';
  }
  if (c.includes('ثانية إعدادي') || c.includes('2apic') || c.includes('2ac') || c.includes('2/')) {
    return 'الثانية إعدادي';
  }
  if (c.includes('أولى إعدادي') || c.includes('1apic') || c.includes('1ac') || c.includes('1/')) {
    return 'الأولى إعدادي';
  }
  if (
    c.includes('ابتدائي') ||
    c.includes('أول') ||
    c.includes('سادس') ||
    c.includes('خامس') ||
    c.includes('رابع')
  ) {
    return 'التعليم الابتدائي';
  }
  if (c.includes('أولي') || c.includes('تمهيدي') || c.includes('روض')) {
    return 'التعليم الأولي';
  }
  return 'الجذع المشترك';
}

function normAr(raw: unknown): string {
  return String(raw ?? '')
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip harakat & tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[:：]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

function formatMassarDate(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '2010-01-15';

  // DD/MM/YYYY or D/M/YYYY
  const dmy = s.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{2,4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = dmy[3].length === 2 ? `20${dmy[3]}` : dmy[3];
    return `${year}-${month}-${day}`;
  }

  // YYYY-MM-DD
  const ymd = s.match(/^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/);
  if (ymd) {
    return `${ymd[1]}-${ymd[2].padStart(2, '0')}-${ymd[3].padStart(2, '0')}`;
  }

  // Excel serial number (e.g. 45701)
  const num = Number(s);
  if (Number.isFinite(num) && num > 15000 && num < 80000) {
    const utcMs = Math.round((num - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
  }

  return s;
}

export interface ParsedMassarWorkbook {
  students: Student[];
  detectedSchoolInfo?: Partial<SchoolInfo>;
  detectedSheets: string[];
}

export async function parseMassarWorkbook(file: File): Promise<ParsedMassarWorkbook> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const parsedStudents: Student[] = [];
  const detectedSchoolInfo: Partial<SchoolInfo> = {};
  const detectedSheets: string[] = [];
  let counter = 1;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: false,
      defval: '',
    });
    if (!grid || grid.length === 0) continue;

    // 1. Dynamically locate the table header row (e.g. Row 10 in Massar exports, or Row 1 in flat files)
    let headerRowIdx = -1;
    const scanLimit = Math.min(40, grid.length);
    for (let r = 0; r < scanLimit; r++) {
      const rowCells = (grid[r] ?? []).map((cell) => normAr(cell));
      const hasLast = rowCells.some((c) => c === 'النسب' || c.includes('النسب') || c === 'nom');
      const hasFirst = rowCells.some(
        (c) => c === 'الاسم' || c.includes('الاسم') || c === 'prenom' || c === 'prénom'
      );
      const hasCode = rowCells.some(
        (c) =>
          c === 'الرمز' ||
          c.includes('مسار') ||
          c === 'massar' ||
          c === 'cne' ||
          c === 'code'
      );
      const hasFull = rowCells.some((c) => c.includes('الاسم الكامل') || c.includes('full name'));

      if ((hasLast && (hasFirst || hasCode)) || (hasCode && hasFull)) {
        headerRowIdx = r;
        break;
      }
    }

    if (headerRowIdx === -1) continue;

    // 2. Scan metadata rows above the table header (الأكاديمية، المديرية الإقليمية، المؤسسة، الجماعة، المستوى، القسم، السنة الدراسية)
    let sheetClassName = '';
    let sheetLevel = '';

    for (let r = 0; r < headerRowIdx; r++) {
      const row = grid[r] ?? [];
      for (let c = 0; c < row.length; c++) {
        const rawCell = String(row[c] ?? '').trim();
        if (!rawCell) continue;
        const normCell = normAr(rawCell);

        // Find the associated value: either after ":" in the same cell, or next non-empty cell to the right
        const pickMetaValue = (): string => {
          const colonIdx = rawCell.indexOf(':');
          if (colonIdx !== -1) {
            const after = rawCell.slice(colonIdx + 1).trim();
            if (after) return after;
          }
          const knownLabels = [
            'الاكاديميه',
            'المديريه',
            'المؤسسه',
            'الجماعه',
            'السنه الدراسيه',
            'الموسم الدراسي',
            'المستوي',
            'القسم',
          ];
          for (let k = c + 1; k < Math.min(row.length, c + 4); k++) {
            const nextVal = String(row[k] ?? '').trim();
            if (nextVal) {
              const normNext = normAr(nextVal);
              if (knownLabels.some((lbl) => normNext.startsWith(lbl))) return '';
              return nextVal;
            }
          }
          return '';
        };

        if (normCell.startsWith('الاكاديميه')) {
          const v = pickMetaValue();
          if (v && !detectedSchoolInfo.academy) detectedSchoolInfo.academy = v;
        } else if (normCell.startsWith('المديريه')) {
          const v = pickMetaValue();
          if (v && !detectedSchoolInfo.directorate) detectedSchoolInfo.directorate = v;
        } else if (normCell.startsWith('المؤسسه')) {
          const v = pickMetaValue();
          if (v && !detectedSchoolInfo.institution) detectedSchoolInfo.institution = v;
        } else if (normCell.startsWith('الجماعه')) {
          const v = pickMetaValue();
          if (v && !detectedSchoolInfo.city) detectedSchoolInfo.city = v;
        } else if (normCell.startsWith('السنه الدراسيه') || normCell.startsWith('الموسم الدراسي')) {
          const v = pickMetaValue();
          if (v && !detectedSchoolInfo.academicYear) detectedSchoolInfo.academicYear = v;
        } else if (normCell.startsWith('المستوي')) {
          const v = pickMetaValue();
          if (v) sheetLevel = v;
        } else if (normCell.startsWith('القسم')) {
          const v = pickMetaValue();
          if (v) sheetClassName = v;
        }
      }
    }

    // Fallback to tab name if it looks like a real class sheet (e.g. "3APIC-1")
    if (!sheetClassName && sheetName && !/^sheet\d*$/i.test(sheetName) && sheetName !== 'لوائح_مسار') {
      sheetClassName = sheetName.trim();
    }

    // 3. Map header columns dynamically
    const headerCells = (grid[headerRowIdx] ?? []).map((cell) => normAr(cell));
    const findCol = (matchers: Array<(h: string) => boolean>): number => {
      for (const m of matchers) {
        const idx = headerCells.findIndex(m);
        if (idx !== -1) return idx;
      }
      return -1;
    };

    const colOrder = findCol([(h) => h === 'رت' || h === 'ر.ت' || h === 'رقم الترتيب']);
    const colCode = findCol([
      (h) => h.includes('مسار') || h === 'الرمز' || h === 'cne' || h === 'massar' || h === 'code',
    ]);
    const colLast = findCol([(h) => h === 'النسب' || h.includes('النسب') || h === 'nom' || h === 'last']);
    const colFirst = findCol([
      (h) => h === 'الاسم' || h === 'الاسم الشخصي' || h === 'prenom' || h === 'prénom' || h === 'first',
    ]);
    const colFull = findCol([
      (h) => h.includes('الاسم الكامل') || h === 'full name' || h === 'التلميذ',
    ]);
    const colGender = findCol([
      (h) => h === 'النوع' || h === 'الجنس' || h === 'genre' || h === 'sexe' || h === 'gender',
    ]);
    const colBirthDate = findCol([
      (h) => h.includes('تاريخ الازدياد') || h.includes('الازدياد') || h.includes('الميلاد') || h.includes('birth'),
    ]);
    const colBirthPlace = findCol([
      (h) => h.includes('مكان الازدياد') || h.includes('مكان الميلاد') || h.includes('lieu'),
    ]);
    const colClass = findCol([(h) => h === 'القسم' || h === 'classe' || h === 'class' || h === 'الفوج']);
    const colLevel = findCol([(h) => h === 'المستوي' || h === 'niveau' || h === 'level']);
    const colGuardian = findCol([(h) => h.includes('ولي') || h.includes('الاب') || h.includes('parent')]);
    const colPhone = findCol([(h) => h.includes('هاتف') || h.includes('tel') || h.includes('gsm')]);
    const colStatus = findCol([(h) => h.includes('الحالة') || h.includes('الوضعية') || h === 'statut' || h === 'status']);

    let sheetCount = 0;

    // 4. Parse student rows after headerRowIdx
    for (let r = headerRowIdx + 1; r < grid.length; r++) {
      const row = grid[r] ?? [];
      const cellStr = (idx: number) => (idx >= 0 ? String(row[idx] ?? '').trim() : '');

      const lastName = cellStr(colLast);
      const firstName = cellStr(colFirst);
      const fullName = cellStr(colFull);

      let finalFirst = firstName;
      let finalLast = lastName;
      if (!finalFirst && !finalLast && fullName) {
        const parts = fullName.split(/\s+/);
        finalFirst = parts[0] ?? '';
        finalLast = parts.slice(1).join(' ');
      }

      // Skip blank/footer/total rows
      if (!finalFirst && !finalLast) continue;
      if (normAr(finalLast).includes('المجموع') || normAr(finalFirst).includes('المجموع')) continue;

      const rawCode = cellStr(colCode);
      const massarCode = rawCode || `M-${counter}`;
      const orderNum = cellStr(colOrder) || `${counter}`;
      const className = cellStr(colClass) || sheetClassName || 'قسم مستورد';
      const level = cellStr(colLevel) || sheetLevel || inferLevelFromClass(className);
      const birthDate = formatMassarDate(cellStr(colBirthDate));
      const birthPlace = cellStr(colBirthPlace);
      const rawGender = normAr(cellStr(colGender));
      const gender: 'ذكر' | 'أنثى' =
        rawGender.includes('انثي') || rawGender.startsWith('f') ? 'أنثى' : 'ذكر';

      const guardianName = cellStr(colGuardian) || `ولي أمر ${finalFirst || finalLast}`;
      const guardianPhone = cellStr(colPhone) || '0660000000';
      const rawStatus = normAr(cellStr(colStatus));
      const status: 'متمدرس' | 'وافد' | 'مغادر' =
        rawStatus.includes('وافد') || rawStatus.includes('arriv')
          ? 'وافد'
          : rawStatus.includes('مغادر') || rawStatus.includes('part') || rawStatus.includes('sort')
          ? 'مغادر'
          : 'متمدرس';

      parsedStudents.push({
        id: `IMP-${Date.now()}-${counter}`,
        massarCode,
        lastName: finalLast || '-',
        firstName: finalFirst || '-',
        className,
        level,
        birthDate,
        birthPlace: birthPlace || undefined,
        gender,
        status,
        repeater: false,
        fileNumber: orderNum,
        shelfCode: `خزانة 1 - رف 1`,
        missingDocs: [],
        guardianName,
        guardianPhone,
        justifiedHours: 0,
        unjustifiedHours: 0,
        ccScore: 12,
        examScore: 12,
        n4Score: 12,
        conductScore: 20,
      });
      counter++;
      sheetCount++;
    }

    if (sheetCount > 0) {
      detectedSheets.push(sheetClassName || sheetName);
    }
  }

  return {
    students: parsedStudents,
    detectedSchoolInfo: Object.keys(detectedSchoolInfo).length > 0 ? detectedSchoolInfo : undefined,
    detectedSheets,
  };
}

export async function parseMassarExcelFile(file: File): Promise<Student[]> {
  const res = await parseMassarWorkbook(file);
  return res.students;
}

function extractPprAndCin(
  combinedRaw: string,
  explicitCin: string,
  explicitPpr: string,
  fallbackIndex: number
): { ppr: string; cin?: string } {
  let cin = explicitCin.trim();
  let ppr = explicitPpr.trim();

  if (combinedRaw.trim()) {
    const tokens = combinedRaw
      .split(/[/|،,]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    for (const tok of tokens) {
      if (/[a-zA-Z]/.test(tok)) {
        if (!cin) cin = tok.toUpperCase();
      } else if (/^\d+$/.test(tok)) {
        if (!ppr) ppr = tok;
      } else if (!ppr) {
        ppr = tok;
      }
    }
  }

  // If explicitPpr actually came from the combined header (contains `/`), clean it
  if (ppr.includes('/')) {
    const firstNumeric = ppr
      .split(/[/|،,]+/)
      .map((t) => t.trim())
      .find((t) => /^\d+$/.test(t));
    ppr = firstNumeric || cin || `PRV-${1000 + fallbackIndex}`;
  }
  if (cin.includes('/')) {
    const firstAlpha = cin
      .split(/[/|،,]+/)
      .map((t) => t.trim())
      .find((t) => /[a-zA-Z]/.test(t));
    cin = firstAlpha ? firstAlpha.toUpperCase() : '';
  }

  return {
    ppr: ppr || cin || `PRV-${1000 + fallbackIndex}`,
    cin: cin || undefined,
  };
}

export async function parseStaffExcelFile(
  file: File,
  fallbackCategory: StaffCategory = 'أستاذ',
  forceCategory = false
): Promise<StaffMember[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const parsed: StaffMember[] = [];
  let counter = 1;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

    for (const row of rows) {
      const normalizedEntries = Object.entries(row).map(([k, v]) => [
        normAr(k),
        String(v ?? '').trim(),
      ]);

      const pick = (candidates: string[]): string => {
        for (const c of candidates) {
          const nc = normAr(c);
          const found = normalizedEntries.find(([k]) => k.includes(nc));
          if (found && found[1]) return found[1];
        }
        return '';
      };

      const fullName = pick([
        'اسم الموظف',
        'اسم السائق',
        'اسم المساعدة',
        'اسم العون',
        'اسم الاستاذ',
        'الاسم الكامل',
        'الاسم',
        'الموظف',
        'nom',
        'name',
      ]);
      if (!fullName) continue;

      const rawCat = normAr(pick(['الفئه', 'الصنف', 'cat', 'type']));
      const detectedCategory: StaffCategory = rawCat.includes('سايق')
        ? 'سائق'
        : rawCat.includes('اداري')
        ? 'إداري'
        : rawCat.includes('مساعد')
        ? 'مساعدة'
        : rawCat.includes('عون')
        ? 'عون خدمة'
        : rawCat.includes('استاذ')
        ? 'أستاذ'
        : fallbackCategory;
      const category: StaffCategory = forceCategory ? fallbackCategory : detectedCategory;

      const combinedId = pick([
        'رقم التاجير / رقم البطاقه',
        'رقم التاخير / رقم البطاقه',
        'التاجير/البطاقه',
        'التاخير/البطاقه',
      ]);
      const explicitCin = pick(['رقم البطاقه الوطنيه', 'البطاقه الوطنيه', 'بطاقه وطنيه', 'cin', 'cni']);
      const explicitPpr = pick(['رقم التاجير', 'التاجير', 'التاخير', 'ppr']);
      const { ppr, cin } = extractPprAndCin(combinedId, explicitCin, explicitPpr, counter);

      const cnss = pick(['رقم الضمان الاجتماعي', 'الضمان الاجتماعي', 'الضمان', 'cnss']);
      const rawContract = normAr(
        pick(['قار / غير قار', 'قار غير قار', 'قار', 'العقد', 'contract', 'الارتباط'])
      );
      const contractType: StaffMember['contractType'] =
        rawContract.includes('غير قار') ||
        rawContract.includes('غيرقار') ||
        rawContract === 'لا' ||
        rawContract === 'non'
          ? 'غير قار'
          : rawContract.includes('ساع')
          ? 'بالساعات'
          : rawContract.includes('مؤقت')
          ? 'مؤقت'
          : 'قار';

      const subjectOrDept =
        pick([
          'المهمه / خط السير',
          'خط السير',
          'المهمه الاداريه',
          'المنصب',
          'المهمه / القسم المكلفه به',
          'المهمه',
          'الماده المدرسه',
          'الماده',
          'القسم',
          'poste',
          'dept',
          'subject',
        ]) || category;
      const degree = pick([
        'رخصه السياقه',
        'الشهاده / التكوين',
        'التاهيل / التكوين',
        'التكوين / التاهيل',
        'الشهاده المحصل عليها',
        'شهاده المحصل عليها',
        'الشهاده',
        'الدبلوم',
        'التكوين',
        'التاهيل',
        'diplome',
        'degree',
      ]);
      const address = pick(['العنوان', 'السكن', 'adresse', 'address']);
      const phone = pick(['الهاتف', 'الجوال', 'tel', 'gsm', 'phone']) || '0660000000';
      const email = pick(['الايميل', 'البريد', 'email', 'mail']);
      const rawPhoto = pick(['صوره', 'الصوره', 'photo', 'image', 'avatar']);
      const photo =
        rawPhoto &&
        (rawPhoto.startsWith('http://') ||
          rawPhoto.startsWith('https://') ||
          rawPhoto.startsWith('data:image/') ||
          rawPhoto.startsWith('/assets/'))
          ? rawPhoto
          : undefined;
      const rawHireDate = pick([
        'تاريخ الالتحاق بالمؤسسه',
        'تاريخ الالتحاق',
        'الالتحاق',
        'التعيين',
        'تاريخ',
        'date',
      ]);
      const hireDate = rawHireDate ? formatMassarDate(rawHireDate) : '2025-09-01';

      parsed.push({
        id: `STF-IMP-${Date.now()}-${counter}`,
        ppr,
        cin,
        cnss: cnss || undefined,
        contractType,
        hireDate,
        fullName,
        category,
        role: `${category} - ${subjectOrDept}`,
        subjectOrDept,
        degree: degree || undefined,
        address: address || undefined,
        phone,
        email: email || undefined,
        photo,
      });
      counter++;
    }
  }

  return parsed;
}

export interface MonthlyRegisterDayExport {
  day: number;
  dayPadded: string;
  shortWeekday: string;
  isWeekend: boolean;
}

export function exportMonthlyAbsenceRegisterExcel(params: {
  students: Student[];
  monthDays: MonthlyRegisterDayExport[];
  entries: Record<string, MonthlyAbsenceEntry>;
  monthTotalHalfDays: number;
  selectedClass: string;
  monthLabel: string;
  selectedMonth: string;
}): void {
  const {
    students,
    monthDays,
    entries,
    monthTotalHalfDays,
    selectedClass,
    monthLabel,
    selectedMonth,
  } = params;

  const formatMark = (m?: 'u' | 'j' | 'l') =>
    m === 'u' ? 'غ' : m === 'j' ? 'م' : m === 'l' ? 'ت' : '';

  const dayColCount = monthDays.length * 2;
  const totalAbsCol = 2 + dayColCount;
  const totalLateCol = totalAbsCol + 1;
  const pctCol = totalLateCol + 1;
  const hiddenMassarCol = pctCol + 1;

  // Row 0: Official Banner
  const bannerRow: (string | number)[] = new Array(hiddenMassarCol + 1).fill('');
  bannerRow[0] = `السجل الشهري للغياب والتأخرات — القسم: ${selectedClass} — شهر: ${monthLabel}`;

  // Row 1: Top Header (matches UI table <thead> row 1)
  const headerRow1: (string | number)[] = ['ر.ت', 'أسماء التلاميذ'];
  for (const wd of monthDays) {
    headerRow1.push(
      wd.isWeekend ? `${wd.day} ${wd.shortWeekday} (عطلة)` : `${wd.day} ${wd.shortWeekday}`
    );
    headerRow1.push('');
  }
  headerRow1.push('عدد الغياب', 'التأخرات', 'النسبة %', 'رقم مسار');

  // Row 2: Sub-header (ص / م under each day, matches UI <thead> row 2)
  const headerRow2: (string | number)[] = ['', ''];
  for (let i = 0; i < monthDays.length; i++) {
    headerRow2.push('ص', 'م');
  }
  headerRow2.push('', '', '', '');

  const aoa: (string | number)[][] = [bannerRow, headerRow1, headerRow2];
  const merges: XLSX.Range[] = [
    // Merge title banner across all visible columns
    { s: { r: 0, c: 0 }, e: { r: 0, c: pctCol } },
    // Merge ر.ت and أسماء التلاميذ vertically across Row 1 & Row 2
    { s: { r: 1, c: 0 }, e: { r: 2, c: 0 } },
    { s: { r: 1, c: 1 }, e: { r: 2, c: 1 } },
    // Merge final columns vertically across Row 1 & Row 2
    { s: { r: 1, c: totalAbsCol }, e: { r: 2, c: totalAbsCol } },
    { s: { r: 1, c: totalLateCol }, e: { r: 2, c: totalLateCol } },
    { s: { r: 1, c: pctCol }, e: { r: 2, c: pctCol } },
    { s: { r: 1, c: hiddenMassarCol }, e: { r: 2, c: hiddenMassarCol } },
  ];

  // Merge each day header horizontally across ص and م
  for (let i = 0; i < monthDays.length; i++) {
    const startCol = 2 + i * 2;
    merges.push({ s: { r: 1, c: startCol }, e: { r: 1, c: startCol + 1 } });
  }

  let classTotalHalves = 0;
  let classTotalLates = 0;

  students.forEach((s, idx) => {
    const e = entries[s.id] ?? {
      unjustifiedHalves: 0,
      justifiedHalves: 0,
      lateCount: 0,
      dailyMarks: {},
    };
    const marks = e.dailyMarks ?? {};
    const totalHalves = e.unjustifiedHalves + e.justifiedHalves;
    const lates = e.lateCount ?? 0;
    const pct = (totalHalves / Math.max(2, monthTotalHalfDays)) * 100;

    classTotalHalves += totalHalves;
    classTotalLates += lates;

    const row: (string | number)[] = [idx + 1, `${s.lastName} ${s.firstName}`];
    for (const wd of monthDays) {
      if (wd.isWeekend) {
        row.push('—', '—');
      } else {
        row.push(
          formatMark(marks[`${wd.dayPadded}-AM`]),
          formatMark(marks[`${wd.dayPadded}-PM`])
        );
      }
    }
    row.push(totalHalves, lates, `${pct.toFixed(1)}%`, s.massarCode);
    aoa.push(row);
  });

  // Footer Row: Class Totals (matches UI footer row)
  const possibleClassHalves = students.length * Math.max(2, monthTotalHalfDays);
  const classPct = possibleClassHalves > 0 ? (classTotalHalves / possibleClassHalves) * 100 : 0;
  const footerRowIdx = aoa.length;
  const footerRow: (string | number)[] = new Array(hiddenMassarCol + 1).fill('');
  footerRow[0] = `مجموع القسم (${students.length} تلميذ)`;
  footerRow[2] = 'الرموز: غ (غياب غير مبرر) · م (غياب مبرر) · ت (تأخر) · (—) السبت والأحد عطلة';
  footerRow[totalAbsCol] = classTotalHalves;
  footerRow[totalLateCol] = classTotalLates;
  footerRow[pctCol] = `${classPct.toFixed(2)}%`;
  aoa.push(footerRow);

  merges.push({ s: { r: footerRowIdx, c: 0 }, e: { r: footerRowIdx, c: 1 } });
  if (dayColCount > 0) {
    merges.push({ s: { r: footerRowIdx, c: 2 }, e: { r: footerRowIdx, c: totalAbsCol - 1 } });
  }

  const mainSheet = XLSX.utils.aoa_to_sheet(aoa);
  mainSheet['!merges'] = merges;

  const cols: XLSX.ColInfo[] = [{ wch: 5 }, { wch: 22 }];
  for (let i = 0; i < dayColCount; i++) {
    cols.push({ wch: 4 });
  }
  cols.push({ wch: 10 }, { wch: 9 }, { wch: 9 }, { wch: 14, hidden: true });
  mainSheet['!cols'] = cols;
  mainSheet['!rows'] = [{ hpt: 24 }, { hpt: 22 }, { hpt: 18 }];
  (mainSheet as Record<string, unknown>)['!views'] = [{ rightToLeft: true }];
  (mainSheet as Record<string, unknown>)['!pageSetup'] = {
    orientation: 'landscape',
    fitToWidth: 1,
    fitToHeight: 0,
  };

  const guideRows = [
    { 'الرمز في Excel': 'غ', 'المعنى': 'غياب غير مبرر (نصف يوم)' },
    { 'الرمز في Excel': 'م', 'المعنى': 'غياب مبرر (نصف يوم)' },
    { 'الرمز في Excel': 'ت', 'المعنى': 'تأخر' },
    { 'الرمز في Excel': '(خانة فارغة)', 'المعنى': 'حاضر' },
    { 'الرمز في Excel': '—', 'المعنى': 'السبت والأحد (عطلة نهاية الأسبوع — لا دراسة)' },
    {
      'الرمز في Excel': 'ملاحظة مهمة',
      'المعنى': 'بعد تعبئة الخانات بـ (غ / م / ت)، احفظ الملف واستورده عبر زر «استيراد Excel»',
    },
  ];
  const guideSheet = XLSX.utils.json_to_sheet(guideRows);
  (guideSheet as Record<string, unknown>)['!views'] = [{ rightToLeft: true }];

  const workbook = XLSX.utils.book_new();
  if (!workbook.Workbook) workbook.Workbook = {};
  workbook.Workbook.Views = [{ RTL: true }];

  XLSX.utils.book_append_sheet(
    workbook,
    mainSheet,
    `السجل_${selectedClass || 'القسم'}_${selectedMonth}`.slice(0, 31)
  );
  XLSX.utils.book_append_sheet(workbook, guideSheet, 'دليل_التعبئة');

  const safeClass = (selectedClass || 'القسم').replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
  XLSX.writeFile(workbook, `السجل_الشهري_للغياب_${safeClass}_${monthLabel}.xlsx`);
}

export interface ParsedMonthlyAbsenceResult {
  entriesByStudentId: Record<string, MonthlyAbsenceEntry>;
  matchedCount: number;
  unmatchedNames: string[];
}

function parseMonthlyMarkCell(raw: unknown): 'u' | 'j' | 'l' | null {
  const v = normAr(raw);
  if (!v || v === '-' || v === '—' || v === 'عطله' || v === 'حاضر' || v === 'h' || v === 'p') {
    return null;
  }
  if (
    v === 'غ' ||
    v === 'غ م' ||
    v === 'غم' ||
    v === 'غير مبرر' ||
    v === 'u' ||
    v === 'x' ||
    v === 'abs' ||
    v === '1'
  ) {
    return 'u';
  }
  if (v === 'م' || v === 'مبرر' || v === 'j') {
    return 'j';
  }
  if (v === 'ت' || v === 'تاخر' || v === 'l' || v === 'r') {
    return 'l';
  }
  return null;
}

export async function parseMonthlyAbsenceRegisterExcel(
  file: File,
  students: Student[],
  weekendDayNumbers: Set<number>,
  preferredClass?: string
): Promise<ParsedMonthlyAbsenceResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  const targetSheetName =
    workbook.SheetNames.find((name) => normAr(name) !== normAr('دليل_التعبئة')) ??
    workbook.SheetNames[0];

  if (!targetSheetName) {
    return { entriesByStudentId: {}, matchedCount: 0, unmatchedNames: [] };
  }

  const sheet = workbook.Sheets[targetSheetName];
  const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    raw: false,
    defval: '',
  });

  if (!grid || grid.length === 0) {
    return { entriesByStudentId: {}, matchedCount: 0, unmatchedNames: [] };
  }

  // Locate header row (handles both our UI-exact 2-row merged header and legacy 1-row headers)
  let headerRowIdx = -1;
  for (let r = 0; r < Math.min(20, grid.length); r++) {
    const row = (grid[r] ?? []).map((cell) => normAr(cell));
    const hasNameCol = row.some(
      (c) =>
        c.includes('اسماء التلاميذ') ||
        c.includes('اسم التلميذ') ||
        c.includes('الاسم الكامل') ||
        c === 'الاسم'
    );
    const hasMassarCol = row.some((c) => c.includes('رقم مسار'));
    if (hasNameCol || hasMassarCol) {
      headerRowIdx = r;
      break;
    }
  }

  if (headerRowIdx === -1) {
    return { entriesByStudentId: {}, matchedCount: 0, unmatchedNames: [] };
  }

  const topHeader = (grid[headerRowIdx] ?? []).map((c) => String(c ?? '').trim());
  const nextRow = (grid[headerRowIdx + 1] ?? []).map((c) => String(c ?? '').trim());
  const isTwoRowHeader = nextRow.some((c) => normAr(c) === 'ص' || normAr(c) === 'م');

  const dataStartIdx = isTwoRowHeader ? headerRowIdx + 2 : headerRowIdx + 1;

  // Map column indices
  let nameColIdx = -1;
  let massarColIdx = -1;
  let classColIdx = -1;
  let totalAbsColIdx = -1;
  let totalLateColIdx = -1;

  const daySlotCols: { colIdx: number; dayNum: number; period: 'AM' | 'PM' }[] = [];

  for (let c = 0; c < Math.max(topHeader.length, nextRow.length); c++) {
    const h = normAr(topHeader[c] ?? '');
    if (
      nameColIdx === -1 &&
      (h.includes('اسماء التلاميذ') ||
        h.includes('اسم التلميذ') ||
        h.includes('الاسم الكامل') ||
        h === 'الاسم')
    ) {
      nameColIdx = c;
      continue;
    }
    if (massarColIdx === -1 && (h.includes('رقم مسار') || h === 'الرمز' || h === 'massar')) {
      massarColIdx = c;
      continue;
    }
    if (classColIdx === -1 && (h === 'القسم' || h === 'class')) {
      classColIdx = c;
      continue;
    }
    if (totalAbsColIdx === -1 && (h.includes('عدد الغياب') || h === 'الغياب')) {
      totalAbsColIdx = c;
      continue;
    }
    if (totalLateColIdx === -1 && (h.includes('التاخرات') || h.includes('عدد التاخرات'))) {
      totalLateColIdx = c;
      continue;
    }

    if (isTwoRowHeader) {
      const sub = normAr(nextRow[c] ?? '');
      if (sub === 'ص' || sub === 'م' || sub === 'am' || sub === 'pm') {
        // Day header might be in current column or left-merged column (c - 1)
        const rawDayLabel = String(topHeader[c] || topHeader[c - 1] || '').trim();
        const dayMatch = rawDayLabel.match(/^(\d{1,2})(?:\D|$)/);
        if (dayMatch) {
          const dayNum = Number(dayMatch[1]);
          if (dayNum >= 1 && dayNum <= 31 && !weekendDayNumbers.has(dayNum)) {
            const period: 'AM' | 'PM' = sub === 'ص' || sub === 'am' ? 'AM' : 'PM';
            daySlotCols.push({ colIdx: c, dayNum, period });
          }
        }
      }
    } else {
      const rawTop = String(topHeader[c] ?? '').trim();
      const m = rawTop.match(/^(\d{1,2})\s*(ص|م|am|pm)(?:\s*\(.*\))?$/i);
      if (m) {
        const dayNum = Number(m[1]);
        if (dayNum >= 1 && dayNum <= 31 && !weekendDayNumbers.has(dayNum)) {
          const p = m[2].toLowerCase();
          const period: 'AM' | 'PM' = p === 'ص' || p === 'am' ? 'AM' : 'PM';
          daySlotCols.push({ colIdx: c, dayNum, period });
        }
      }
    }
  }

  const byMassar = new Map<string, Student>();
  const byName = new Map<string, Student[]>();
  for (const s of students) {
    if (s.massarCode) {
      byMassar.set(s.massarCode.trim().toLowerCase(), s);
    }
    const fullA = normAr(`${s.lastName} ${s.firstName}`);
    const fullB = normAr(`${s.firstName} ${s.lastName}`);
    for (const key of [fullA, fullB]) {
      if (!key) continue;
      const arr = byName.get(key) ?? [];
      arr.push(s);
      byName.set(key, arr);
    }
  }

  const entriesByStudentId: Record<string, MonthlyAbsenceEntry> = {};
  const unmatchedNames: string[] = [];
  let matchedCount = 0;

  for (let r = dataStartIdx; r < grid.length; r++) {
    const row = grid[r] ?? [];
    const rawName = nameColIdx >= 0 ? String(row[nameColIdx] ?? '').trim() : '';
    const rawMassar = massarColIdx >= 0 ? String(row[massarColIdx] ?? '').trim() : '';
    const rawClass =
      classColIdx >= 0 ? String(row[classColIdx] ?? '').trim() : preferredClass ?? '';

    if (!rawName && !rawMassar) continue;
    const normName = normAr(rawName);
    if (normName.includes('مجموع القسم') || normName.includes('المجموع العام')) continue;

    let student: Student | undefined;
    if (rawMassar) {
      student = byMassar.get(rawMassar.trim().toLowerCase());
    }
    if (!student && normName) {
      const candidates = byName.get(normName) ?? [];
      if (candidates.length === 1) {
        student = candidates[0];
      } else if (candidates.length > 1) {
        student =
          candidates.find((c) => normAr(c.className) === normAr(rawClass)) ?? candidates[0];
      }
    }

    if (!student) {
      if (rawName) unmatchedNames.push(rawName);
      continue;
    }

    const dailyMarks: Record<string, 'u' | 'j' | 'l'> = {};
    for (const slot of daySlotCols) {
      const cellVal = row[slot.colIdx];
      const mark = parseMonthlyMarkCell(cellVal);
      if (mark) {
        const key = `${String(slot.dayNum).padStart(2, '0')}-${slot.period}`;
        dailyMarks[key] = mark;
      }
    }

    let uCount = 0;
    let jCount = 0;
    let lCount = 0;
    for (const val of Object.values(dailyMarks)) {
      if (val === 'u') uCount++;
      else if (val === 'j') jCount++;
      else if (val === 'l') lCount++;
    }

    if (daySlotCols.length === 0 || (uCount === 0 && jCount === 0 && lCount === 0)) {
      const rawTotalAbs =
        totalAbsColIdx >= 0 ? Number(String(row[totalAbsColIdx] ?? '').trim()) || 0 : 0;
      const rawLates =
        totalLateColIdx >= 0 ? Number(String(row[totalLateColIdx] ?? '').trim()) || 0 : 0;
      if (rawTotalAbs > 0) uCount = Math.max(0, Math.round(rawTotalAbs));
      if (rawLates > 0) lCount = Math.max(0, Math.round(rawLates));
    }

    entriesByStudentId[student.id] = {
      unjustifiedHalves: uCount,
      justifiedHalves: jCount,
      lateCount: lCount,
      dailyMarks,
    };
    matchedCount++;
  }

  return { entriesByStudentId, matchedCount, unmatchedNames };
}

/* ======================================================================
   تصدير واستيراد سجل تتبع تسليم الفروض (Excel)
   ====================================================================== */

export interface ExportHomeworkTrackingParams {
  items: HomeworkTrackingItem[];
  schoolInfo?: SchoolInfo;
  staffMembers?: StaffMember[];
  classes?: string[];
}

export function exportHomeworkTrackingExcel(params: ExportHomeworkTrackingParams): void {
  const { items, schoolInfo, staffMembers = [], classes = [] } = params;

  let rowsToExport: Record<string, string | number | boolean>[] = [];

  if (items.length > 0) {
    rowsToExport = items.map((item, idx) => ({
      'ر.ت': idx + 1,
      'اسم الأستاذ(ة)': item.teacherName,
      'المادة الدراسية': item.subject,
      'القسم': item.className,
      'الفرض': item.term,
      'الأسدوس': item.semester || 'الأسدوس الأول',
      'آخر أجل للتسليم': item.dueDate || '',
      'تاريخ التسليم الفعلي': item.submittedDate || '',
      'تم مسك النقط في مسار': item.massarEntered ? 'نعم' : 'لا',
      'وضعية الفرض': item.status,
      'عدد أوراق التحرير': item.papersCount || 30,
    }));
  } else {
    // إنشاء نموذج جاهز للملء انطلاقاً من لائحة الأساتذة والأقسام المتوفرة
    const teachers = staffMembers.filter((s) => s.category === 'أستاذ');
    if (teachers.length > 0 && classes.length > 0) {
      teachers.forEach((t, idx) => {
        const cls = classes[idx % classes.length];
        rowsToExport.push({
          'ر.ت': idx + 1,
          'اسم الأستاذ(ة)': t.fullName,
          'المادة الدراسية': t.subjectOrDept || 'المادة',
          'القسم': cls,
          'الفرض': 'الفرض الأول',
          'الأسدوس': 'الأسدوس الأول',
          'آخر أجل للتسليم': new Date().toISOString().slice(0, 10),
          'تاريخ التسليم الفعلي': '',
          'تم مسك النقط في مسار': 'لا',
          'وضعية الفرض': 'قيد الانتظار',
          'عدد أوراق التحرير': 30,
        });
      });
    } else {
      // أسطر نموذجية افتراضية في حالة عدم توفر أساتذة مسجلين
      rowsToExport = [
        {
          'ر.ت': 1,
          'اسم الأستاذ(ة)': 'أحمد المنصوري',
          'المادة الدراسية': 'الرياضيات',
          'القسم': classes[0] || '1BAC-1',
          'الفرض': 'الفرض الأول',
          'الأسدوس': 'الأسدوس الأول',
          'آخر أجل للتسليم': new Date().toISOString().slice(0, 10),
          'تاريخ التسليم الفعلي': '',
          'تم مسك النقط في مسار': 'لا',
          'وضعية الفرض': 'قيد الانتظار',
          'عدد أوراق التحرير': 30,
        },
        {
          'ر.ت': 2,
          'اسم الأستاذ(ة)': 'فاطمة الزهراء العلمي',
          'المادة الدراسية': 'الفيزياء والكيمياء',
          'القسم': classes[0] || '1BAC-1',
          'الفرض': 'الفرض الأول',
          'الأسدوس': 'الأسدوس الأول',
          'آخر أجل للتسليم': new Date().toISOString().slice(0, 10),
          'تاريخ التسليم الفعلي': '',
          'تم مسك النقط في مسار': 'لا',
          'وضعية الفرض': 'قيد الانتظار',
          'عدد أوراق التحرير': 32,
        },
      ];
    }
  }

  const worksheet = XLSX.utils.json_to_sheet(rowsToExport);
  worksheet['!cols'] = [
    { wch: 6 },  // ر.ت
    { wch: 25 }, // الأستاذ
    { wch: 20 }, // المادة
    { wch: 18 }, // القسم
    { wch: 15 }, // الفرض
    { wch: 15 }, // الأسدوس
    { wch: 16 }, // آخر أجل
    { wch: 18 }, // تاريخ التسليم
    { wch: 18 }, // مسك مسار
    { wch: 15 }, // الوضعية
    { wch: 16 }, // عدد الأوراق
  ];

  const workbook = XLSX.utils.book_new();
  if (!workbook.Workbook) workbook.Workbook = {};
  workbook.Workbook.Views = [{ RTL: true }];
  XLSX.utils.book_append_sheet(workbook, worksheet, 'تتبع_تسليم_الفروض');

  const fileName = `سجل_تتبع_تسليم_الفروض_${(schoolInfo?.academicYear || '2026-2027').replace(/[\/\\]/g, '-')}.xlsx`;
  XLSX.writeFile(workbook, fileName);
}

export interface ParsedHomeworkTrackingResult {
  items: HomeworkTrackingItem[];
  matchedCount: number;
}

export async function parseHomeworkTrackingExcel(
  file: File,
  existingItems: HomeworkTrackingItem[] = []
): Promise<ParsedHomeworkTrackingResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('الملف لا يحتوي على أي ورقة عمل.');
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rawRows: any[][] = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

  if (rawRows.length === 0) {
    throw new Error('ورقة العمل فارغة.');
  }

  // البحث عن سطر العناوين (Header)
  let headerRowIdx = -1;
  for (let r = 0; r < Math.min(rawRows.length, 15); r++) {
    const rowStr = rawRows[r].map((c) => String(c ?? '')).join(' ');
    if (
      /(أستاذ|استاذ|enseignant|المادة|الفرض|تتبع)/i.test(rowStr) &&
      /(مادة|قسم|classe|فرض|devoir|اجل|أجل)/i.test(rowStr)
    ) {
      headerRowIdx = r;
      break;
    }
  }

  if (headerRowIdx === -1) {
    headerRowIdx = 0;
  }

  const headers = rawRows[headerRowIdx].map((c) => String(c ?? '').trim());

  const findCol = (pattern: RegExp): number =>
    headers.findIndex((h) => pattern.test(normAr(h)));

  const teacherIdx = findCol(/(استاذ|أستاذ|enseignant|المدرس|الاسم)/i);
  const subjectIdx = findCol(/(ماده|مادة|matiere|discipline)/i);
  const classIdx = findCol(/(قسم|classe|فصل|مستوي)/i);
  const termIdx = findCol(/(فرض|devoir|مراقبه|تقويم)/i);
  const semesterIdx = findCol(/(اسدوس|أسدوس|دوره|دورة|semestre)/i);
  const dueDateIdx = findCol(/(اجل|أجل|limite|تاريخ.*محدد|date.*prev)/i);
  const submittedDateIdx = findCol(/(تاريخ.*تسليم|تاريخ.*فعلي|remise|date.*eff|date.*depot)/i);
  const massarIdx = findCol(/(مسار|massar|مسك)/i);
  const statusIdx = findCol(/(وضعيه|وضعية|حاله|حالة|statut|etat)/i);
  const papersCountIdx = findCol(/(اوراق|أوراق|copies|دفاتر)/i);

  if (teacherIdx === -1 && subjectIdx === -1 && classIdx === -1) {
    throw new Error('لم يتم التعرف على أعمدة جدول التتبع. تأكد من وجود عمود الأستاذ والمادة والقسم.');
  }

  const nextItems = [...existingItems];
  let matchedCount = 0;
  const todayStr = new Date().toISOString().slice(0, 10);

  for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    if (!row || row.length === 0) continue;

    const teacherName = teacherIdx >= 0 ? String(row[teacherIdx] ?? '').trim() : '';
    if (!teacherName || teacherName === 'ر.ت' || teacherName.startsWith('المجموع') || teacherName.includes('===') || teacherName.includes('وزارة')) {
      continue;
    }

    const subject = subjectIdx >= 0 ? String(row[subjectIdx] ?? '').trim() || 'عامة' : 'عامة';
    const className = classIdx >= 0 ? String(row[classIdx] ?? '').trim() || 'القسم' : 'القسم';

    // معالجة رقم الفرض
    const rawTerm = termIdx >= 0 ? String(row[termIdx] ?? '').trim() : '';
    let term: HomeworkTrackingItem['term'] = 'الفرض الأول';
    if (/2|ثاني|deux/i.test(rawTerm)) term = 'الفرض الثاني';
    else if (/3|ثالث|trois/i.test(rawTerm)) term = 'الفرض الثالث';
    else if (/4|رابع|quatre/i.test(rawTerm)) term = 'الفرض الرابع';

    // معالجة الأسدوس
    const rawSemester = semesterIdx >= 0 ? String(row[semesterIdx] ?? '').trim() : '';
    const semester: HomeworkTrackingItem['semester'] = /2|ثاني/i.test(rawSemester)
      ? 'الأسدوس الثاني'
      : 'الأسدوس الأول';

    // معالجة التواريخ
    const rawDueDate = dueDateIdx >= 0 ? row[dueDateIdx] : '';
    const dueDate = rawDueDate ? formatMassarDate(rawDueDate) : todayStr;

    const rawSubDate = submittedDateIdx >= 0 ? row[submittedDateIdx] : '';
    const submittedDate = rawSubDate ? formatMassarDate(rawSubDate) : '';

    // معالجة مسك مسار
    const rawMassar = massarIdx >= 0 ? normAr(row[massarIdx]) : '';
    const massarEntered = /(نعم|تم|ممسوك|oui|vrai|true|1)/i.test(rawMassar);

    // معالجة الوضعية
    const rawStatus = statusIdx >= 0 ? normAr(row[statusIdx]) : '';
    let status: HomeworkTrackingItem['status'] = 'قيد الانتظار';
    if (/(تم|مسلم|remis|fait)/i.test(rawStatus)) {
      status = 'تم التسليم';
    } else if (/(متاخر|متأخر|retard)/i.test(rawStatus)) {
      status = 'متأخر';
    } else if (submittedDate) {
      status = 'تم التسليم';
    } else if (dueDate && dueDate < todayStr) {
      status = 'متأخر';
    }

    const papersCount = papersCountIdx >= 0 ? Number(row[papersCountIdx]) || 30 : 30;

    // التحقق هل الفرض موجود مسبقاً بنفس الأستاذ والقسم ورقم الفرض
    const matchKey = (t: string, c: string, trm: string) =>
      `${normAr(t)}|${normAr(c)}|${normAr(trm)}`;
    const currentKey = matchKey(teacherName, className, term);

    const existingIdx = nextItems.findIndex((it) =>
      matchKey(it.teacherName, it.className, it.term) === currentKey
    );

    if (existingIdx >= 0) {
      nextItems[existingIdx] = {
        ...nextItems[existingIdx],
        subject,
        semester,
        dueDate,
        submittedDate: submittedDate || nextItems[existingIdx].submittedDate,
        massarEntered: massarEntered || nextItems[existingIdx].massarEntered,
        status: status !== 'قيد الانتظار' ? status : nextItems[existingIdx].status,
        papersCount,
      };
    } else {
      nextItems.unshift({
        id: `HW-${Date.now()}-${r}`,
        teacherName,
        subject,
        className,
        term,
        semester,
        dueDate,
        submittedDate,
        papersCount,
        massarEntered,
        status,
      });
    }
    matchedCount++;
  }

  return { items: nextItems, matchedCount };
}

