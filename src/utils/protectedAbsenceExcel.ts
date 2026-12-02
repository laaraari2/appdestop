import ExcelJS from 'exceljs';
import type { MonthlyAbsenceStore, SchoolInfo, Student } from '../types/school';
import { EXCEL_PROTECTION_ENABLED } from '../config/buildConfig';
import { applyXmlSheetProtectionToBuffer } from './excelZipProtection';

export interface ProtectedSheetDay {
  index: number;
  name: string;
  dateStr: string;
  dayPadded: string;
  monthKey: string;
  displayDate: string;
}

export type AbsenceMarkCode = '' | 'u' | 'j' | 'l';

export interface ParsedAbsenceUpdate {
  studentId: string;
  monthKey: string;
  dayPadded: string;
  dateStr: string;
  period: 'AM' | 'PM';
  mark: AbsenceMarkCode;
}

export interface ParseProtectedAbsenceResult {
  className: string;
  updates: ParsedAbsenceUpdate[];
  matchedStudentsCount: number;
  markedAbsencesCount: number;
}

const SHEET_LOCK_PASSWORD = 'Mouain@Absence#2026!Lock';
const SIG_SHEET_NAME = '_MOUAIN_SIG';
const SIG_SALT = 'MOUAIN-ABSENCE-INTEGRITY-V1-2026';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FF94A3B8' } },
  left: { style: 'thin', color: { argb: 'FF94A3B8' } },
  bottom: { style: 'thin', color: { argb: 'FF94A3B8' } },
  right: { style: 'thin', color: { argb: 'FF94A3B8' } },
};

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: { argb: 'FF1E293B' } },
  left: { style: 'thin', color: { argb: 'FF334155' } },
  bottom: { style: 'medium', color: { argb: 'FF1E293B' } },
  right: { style: 'thin', color: { argb: 'FF334155' } },
};

/**
 * Deterministic tamper-evident signature (FNV-1a 64-bit style dual-lane hex)
 */
function computeIntegritySignature(payload: string): string {
  const input = `${SIG_SALT}|${payload}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0').toUpperCase();
  return `MN-${part1}-${part2}`;
}

function buildSignaturePayload(
  className: string,
  days: Array<{ dateStr: string }>,
  studentRows: Array<{ massarCode: string; fullName: string }>
): string {
  const daysPart = days.map((d) => d.dateStr).join(',');
  const studentsPart = studentRows
    .map((s) => `${s.massarCode.trim()}::${s.fullName.trim()}`)
    .join(';');
  return `${className.trim()}|${daysPart}|${studentsPart}`;
}

function markToArabicSymbol(mark?: string): string {
  if (mark === 'u') return 'غ';
  if (mark === 'j') return 'م';
  if (mark === 'l') return 'ت';
  return '';
}

function symbolToMarkCode(raw: string): AbsenceMarkCode | null {
  const val = raw.trim();
  if (val === '') return '';
  if (val === 'غ' || val === 'A' || val === 'a') return 'u';
  if (val === 'م' || val === 'J' || val === 'j') return 'j';
  if (val === 'ت' || val === 'R' || val === 'r') return 'l';
  return null;
}

function getCellText(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v === null || v === undefined) return '';
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
    return String(v).trim();
  }
  if (typeof v === 'object' && 'text' in v && typeof v.text === 'string') {
    return v.text.trim();
  }
  if (typeof v === 'object' && 'result' in v && v.result !== undefined) {
    return String(v.result).trim();
  }
  return String(v).trim();
}

export async function exportProtectedAbsenceSheetExcel(params: {
  className: string;
  weekLabel: string;
  days: ProtectedSheetDay[];
  students: Student[];
  schoolInfo: SchoolInfo;
  monthlyAbsenceStore?: MonthlyAbsenceStore;
  markedCells?: Record<string, boolean>;
  isFr?: boolean;
}): Promise<void> {
  const {
    className,
    weekLabel,
    days,
    students,
    schoolInfo,
    monthlyAbsenceStore,
    markedCells = {},
    isFr = false,
  } = params;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'المعين للحارس العام للخارجية';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet('سجل_الغياب_المحمي', {
    views: [{ rightToLeft: true }],
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9, // A4
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const totalCols = 3 + days.length * 2;

  // Column widths
  worksheet.getColumn(1).width = 6; // ر.ت
  worksheet.getColumn(2).width = 15; // رقم مسار
  worksheet.getColumn(3).width = 28; // النسب والاسم
  for (let i = 0; i < days.length * 2; i++) {
    worksheet.getColumn(4 + i).width = 6.5;
  }

  // Row 1: Official Header
  worksheet.mergeCells(1, 1, 1, totalCols);
  const r1 = worksheet.getCell(1, 1);
  r1.value = `المملكة المغربية - وزارة التربية الوطنية والتعليم الأولي والرياضة | مؤسسة: ${schoolInfo.institution || 'المؤسسة'}`;
  r1.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
  r1.alignment = { horizontal: 'center', vertical: 'middle' };
  r1.protection = { locked: true };
  worksheet.getRow(1).height = 24;

  // Row 2: Sheet Title & Period
  worksheet.mergeCells(2, 1, 2, totalCols);
  const r2 = worksheet.getCell(2, 1);
  r2.value = `سجل الغياب اليومي المحمي — القسم: ${className} | الفترة: ${weekLabel}`;
  r2.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FF0F172A' } };
  r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  r2.protection = { locked: true };
  worksheet.getRow(2).height = 22;

  // Row 3: Instructions Banner
  worksheet.mergeCells(3, 1, 3, totalCols);
  const r3 = worksheet.getCell(3, 1);
  r3.value =
    'ملف محمي: يُسمح فقط بإدخال رموز الغياب في خانات (ص / م) من القائمة: غ = غياب غير مبرر | م = غياب مبرر | ت = تأخر | فارغ = حاضر';
  r3.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF991B1B' } };
  r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } };
  r3.alignment = { horizontal: 'center', vertical: 'middle' };
  r3.protection = { locked: true };
  worksheet.getRow(3).height = 20;

  // Row 4 & 5: Table Headers
  const headerTopRow = 4;
  const headerSubRow = 5;
  worksheet.getRow(headerTopRow).height = 26;
  worksheet.getRow(headerSubRow).height = 20;

  worksheet.mergeCells(headerTopRow, 1, headerSubRow, 1);
  worksheet.mergeCells(headerTopRow, 2, headerSubRow, 2);
  worksheet.mergeCells(headerTopRow, 3, headerSubRow, 3);

  const staticHeaders = [
    { col: 1, label: isFr ? 'N°' : 'ر.ت' },
    { col: 2, label: isFr ? 'Code Massar' : 'رقم مسار' },
    { col: 3, label: isFr ? 'Nom et Prénom' : 'النسب والاسم' },
  ];

  staticHeaders.forEach(({ col, label }) => {
    const cell = worksheet.getCell(headerTopRow, col);
    cell.value = label;
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF87322C' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = HEADER_BORDER;
    cell.protection = { locked: true };
    worksheet.getCell(headerSubRow, col).border = HEADER_BORDER;
    worksheet.getCell(headerSubRow, col).protection = { locked: true };
  });

  days.forEach((d, dIdx) => {
    const amCol = 4 + dIdx * 2;
    const pmCol = amCol + 1;

    worksheet.mergeCells(headerTopRow, amCol, headerTopRow, pmCol);
    const dayCell = worksheet.getCell(headerTopRow, amCol);
    dayCell.value = `${d.name}\n(${d.displayDate})`;
    dayCell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FFFFFFFF' } };
    dayCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    dayCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    dayCell.border = HEADER_BORDER;
    dayCell.protection = { locked: true };

    const amSub = worksheet.getCell(headerSubRow, amCol);
    amSub.value = isFr ? 'M' : 'ص';
    amSub.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    amSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } };
    amSub.alignment = { horizontal: 'center', vertical: 'middle' };
    amSub.border = HEADER_BORDER;
    amSub.protection = { locked: true };

    const pmSub = worksheet.getCell(headerSubRow, pmCol);
    pmSub.value = isFr ? 'S' : 'م';
    pmSub.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF0F172A' } };
    pmSub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCBD5E1' } };
    pmSub.alignment = { horizontal: 'center', vertical: 'middle' };
    pmSub.border = HEADER_BORDER;
    pmSub.protection = { locked: true };
  });

  // Student Data Rows starting at Row 6
  const startRow = 6;
  const studentRowsForSig: Array<{ massarCode: string; fullName: string }> = [];

  students.forEach((s, idx) => {
    const r = startRow + idx;
    worksheet.getRow(r).height = 20;
    const zebraBg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';
    const fullName = `${s.lastName} ${s.firstName}`.trim();

    studentRowsForSig.push({
      massarCode: s.massarCode || s.id,
      fullName,
    });

    // Col 1: Index (LOCKED)
    const c1 = worksheet.getCell(r, 1);
    c1.value = idx + 1;
    c1.font = { name: 'Arial', size: 9.5, color: { argb: 'FF475569' } };
    c1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    c1.alignment = { horizontal: 'center', vertical: 'middle' };
    c1.border = THIN_BORDER;
    c1.protection = { locked: true };

    // Col 2: Massar Code (LOCKED)
    const c2 = worksheet.getCell(r, 2);
    c2.value = s.massarCode || s.id;
    c2.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
    c2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    c2.alignment = { horizontal: 'center', vertical: 'middle' };
    c2.border = THIN_BORDER;
    c2.protection = { locked: true };

    // Col 3: Full Name (LOCKED)
    const c3 = worksheet.getCell(r, 3);
    c3.value = fullName;
    c3.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF0F172A' } };
    c3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    c3.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
    c3.border = THIN_BORDER;
    c3.protection = { locked: true };

    // Day AM/PM cells (UNLOCKED + STRICT DATA VALIDATION)
    days.forEach((d, dIdx) => {
      const amCol = 4 + dIdx * 2;
      const pmCol = amCol + 1;

      const amKey = `${s.id}|${d.dateStr}|ص`;
      const pmKey = `${s.id}|${d.dateStr}|م`;

      const storeAm =
        monthlyAbsenceStore?.[d.monthKey]?.entries?.[s.id]?.dailyMarks?.[`${d.dayPadded}-AM`];
      const storePm =
        monthlyAbsenceStore?.[d.monthKey]?.entries?.[s.id]?.dailyMarks?.[`${d.dayPadded}-PM`];

      const amSymbol =
        markedCells[amKey] !== undefined
          ? markedCells[amKey]
            ? 'غ'
            : ''
          : markToArabicSymbol(storeAm);
      const pmSymbol =
        markedCells[pmKey] !== undefined
          ? markedCells[pmKey]
            ? 'غ'
            : ''
          : markToArabicSymbol(storePm);

      [
        { col: amCol, val: amSymbol },
        { col: pmCol, val: pmSymbol },
      ].forEach(({ col, val }) => {
        const cell = worksheet.getCell(r, col);
        cell.value = val;
        cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF991B1B' } };
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: val ? 'FFFEE2E2' : 'FFFEFCE8' }, // subtle yellow editable tint
        };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
        cell.border = THIN_BORDER;

        // ONLY these cells are unlocked for editing!
        cell.protection = { locked: false };
      });
    });
  });

  // Protect main worksheet if enabled: strictly lock structure, cells, rows, and columns
  if (EXCEL_PROTECTION_ENABLED) {
    await worksheet.protect('1234', {
      selectLockedCells: true,
      selectUnlockedCells: true,
      formatCells: false,
      formatColumns: false,
      formatRows: false,
      insertColumns: false,
      insertRows: false,
      insertHyperlinks: false,
      deleteColumns: false,
      deleteRows: false,
      sort: false,
      autoFilter: false,
      pivotTables: false,
    });
  }

  // Hidden verification sheet
  const sigSheet = workbook.addWorksheet(SIG_SHEET_NAME, {
    state: 'veryHidden',
  });
  const payload = buildSignaturePayload(className, days, studentRowsForSig);
  const signature = computeIntegritySignature(payload);

  sigSheet.getCell('A1').value = signature;
  sigSheet.getCell('A2').value = className;
  sigSheet.getCell('A3').value = JSON.stringify(days);
  sigSheet.getCell('A4').value = JSON.stringify(
    students.map((s) => ({ id: s.id, massarCode: s.massarCode || s.id }))
  );
  sigSheet.getCell('A5').value = new Date().toISOString();

  if (EXCEL_PROTECTION_ENABLED) {
    await sigSheet.protect('1234', {
      selectLockedCells: false,
      selectUnlockedCells: false,
    });
  }

  // Write and apply bullet-proof XML protection
  const rawBuffer = await workbook.xlsx.writeBuffer();
  const blob = await applyXmlSheetProtectionToBuffer(rawBuffer, EXCEL_PROTECTION_ENABLED);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const firstDate = days[0]?.dateStr || new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = EXCEL_PROTECTION_ENABLED
    ? `سجل_الغياب_المحمي_${className}_${firstDate}.xlsx`
    : `سجل_الغياب_المفتوح_${className}_${firstDate}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function parseProtectedAbsenceSheetExcel(
  file: File,
  students: Student[],
  expectedClassName?: string
): Promise<ParseProtectedAbsenceResult> {
  const arrayBuffer = await file.arrayBuffer();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(arrayBuffer);

  const sigSheet = workbook.getWorksheet(SIG_SHEET_NAME);
  const mainSheet =
    workbook.getWorksheet('سجل_الغياب_المحمي') ||
    workbook.worksheets.find((ws) => ws.name !== SIG_SHEET_NAME);

  if (!sigSheet || !mainSheet) {
    throw new Error(
      'تم رفض الملف: هذا الملف غير صادر عن التطبيق أو تم نسخه إلى مصنف جديد بدون بصمة التحقق.'
    );
  }

  const storedSig = getCellText(sigSheet.getCell('A1'));
  const storedClass = getCellText(sigSheet.getCell('A2'));
  const storedDaysRaw = getCellText(sigSheet.getCell('A3'));
  const storedStudentsRaw = getCellText(sigSheet.getCell('A4'));

  if (!storedSig || !storedClass || !storedDaysRaw || !storedStudentsRaw) {
    throw new Error('تم رفض الملف: بيانات التحقق المخفية غير مكتملة أو تالفة.');
  }

  let days: ProtectedSheetDay[] = [];
  let storedStudents: Array<{ id: string; massarCode: string }> = [];
  try {
    days = JSON.parse(storedDaysRaw);
    storedStudents = JSON.parse(storedStudentsRaw);
  } catch {
    throw new Error('تم رفض الملف: تعذر قراءة بيانات التحقق الداخلية.');
  }

  if (expectedClassName && storedClass !== expectedClassName) {
    throw new Error(
      `هذا الملف خاص بقسم (${storedClass}) وليس بالقسم المحدد حالياً (${expectedClassName}).`
    );
  }

  // Read visible student rows from row 6 onward and verify integrity against signature
  const startRow = 6;
  const visibleRowsForSig: Array<{ massarCode: string; fullName: string }> = [];
  for (let i = 0; i < storedStudents.length; i++) {
    const r = startRow + i;
    const massarCode = getCellText(mainSheet.getCell(r, 2));
    const fullName = getCellText(mainSheet.getCell(r, 3));
    visibleRowsForSig.push({ massarCode, fullName });
  }

  const recomputedSig = computeIntegritySignature(
    buildSignaturePayload(storedClass, days, visibleRowsForSig)
  );

  if (recomputedSig !== storedSig) {
    throw new Error(
      'تم رفض الملف: تم اكتشاف تعديل غير مصرح به في أسماء التلاميذ أو أرقام مسار أو بنية الجدول!'
    );
  }

  // Build quick lookup from massarCode/id to Student
  const studentByMassar = new Map<string, Student>();
  const studentById = new Map<string, Student>();
  students.forEach((s) => {
    if (s.massarCode) studentByMassar.set(s.massarCode.trim(), s);
    studentById.set(s.id, s);
  });

  const updates: ParsedAbsenceUpdate[] = [];
  let matchedStudentsCount = 0;
  let markedAbsencesCount = 0;

  for (let i = 0; i < storedStudents.length; i++) {
    const r = startRow + i;
    const meta = storedStudents[i];
    const student =
      studentById.get(meta.id) || studentByMassar.get(meta.massarCode.trim());
    if (!student) continue;

    matchedStudentsCount++;

    for (let dIdx = 0; dIdx < days.length; dIdx++) {
      const day = days[dIdx];
      const amCol = 4 + dIdx * 2;
      const pmCol = amCol + 1;

      const amRaw = getCellText(mainSheet.getCell(r, amCol));
      const pmRaw = getCellText(mainSheet.getCell(r, pmCol));

      const amMark = symbolToMarkCode(amRaw);
      const pmMark = symbolToMarkCode(pmRaw);

      if (amMark === null) {
        throw new Error(
          `قيمة غير صالحة ("${amRaw}") في خانة الصباح للتلميذ ${visibleRowsForSig[i].fullName} بتاريخ ${day.displayDate}.`
        );
      }
      if (pmMark === null) {
        throw new Error(
          `قيمة غير صالحة ("${pmRaw}") في خانة المساء للتلميذ ${visibleRowsForSig[i].fullName} بتاريخ ${day.displayDate}.`
        );
      }

      if (amMark !== '') markedAbsencesCount++;
      if (pmMark !== '') markedAbsencesCount++;

      updates.push({
        studentId: student.id,
        monthKey: day.monthKey,
        dayPadded: day.dayPadded,
        dateStr: day.dateStr,
        period: 'AM',
        mark: amMark,
      });

      updates.push({
        studentId: student.id,
        monthKey: day.monthKey,
        dayPadded: day.dayPadded,
        dateStr: day.dateStr,
        period: 'PM',
        mark: pmMark,
      });
    }
  }

  return {
    className: storedClass,
    updates,
    matchedStudentsCount,
    markedAbsencesCount,
  };
}
