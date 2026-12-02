import ExcelJS from 'exceljs';
import type { MonthlyAbsenceEntry, SchoolInfo, Student } from '../types/school';
import type { MonthlyRegisterDayExport } from './excelUtils';
import { getEmblemPngBase64 } from './moroccanEmblem';
import { EXCEL_PROTECTION_ENABLED } from '../config/buildConfig';
import { applyXmlSheetProtectionToBuffer } from './excelZipProtection';

function colLetter(col1Based: number): string {
  let n = col1Based;
  let str = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    str = String.fromCharCode(65 + rem) + str;
    n = Math.floor((n - 1) / 26);
  }
  return str;
}

const THIN_BORDER_COLOR = { argb: 'FF94A3B8' };
const DARK_BORDER_COLOR = { argb: 'FF334155' };

const CELL_THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: THIN_BORDER_COLOR },
  left: { style: 'thin', color: THIN_BORDER_COLOR },
  bottom: { style: 'thin', color: THIN_BORDER_COLOR },
  right: { style: 'thin', color: THIN_BORDER_COLOR },
};

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'medium', color: DARK_BORDER_COLOR },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'medium', color: DARK_BORDER_COLOR },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
};

export async function exportStyledMonthlyAbsenceExcel(params: {
  students: Student[];
  monthDays: MonthlyRegisterDayExport[];
  entries: Record<string, MonthlyAbsenceEntry>;
  monthTotalHalfDays: number;
  selectedClass: string;
  monthLabel: string;
  selectedMonth: string;
  schoolInfo: SchoolInfo;
}): Promise<void> {
  const {
    students,
    monthDays,
    entries,
    monthTotalHalfDays,
    selectedClass,
    monthLabel,
    selectedMonth,
    schoolInfo,
  } = params;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'الإدارة التربوية';
  workbook.created = new Date();
  workbook.views = [{ x: 0, y: 0, width: 16000, height: 10000, firstSheet: 0, activeTab: 0, visibility: 'visible' }];

  const safeSheetClass = (selectedClass || 'القسم').replace(/[*?:\\/[\]]/g, '_');
  const worksheet = workbook.addWorksheet(
    `السجل_${safeSheetClass}_${selectedMonth}`.slice(0, 31),
    {
      views: [
        {
          state: 'frozen',
          xSplit: 2,
          ySplit: 7,
          rightToLeft: true,
          showGridLines: true,
        },
      ],
      pageSetup: {
        paperSize: 9, // A4
        orientation: 'landscape',
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        margins: {
          left: 0.25,
          right: 0.25,
          top: 0.35,
          bottom: 0.35,
          header: 0.15,
          footer: 0.15,
        },
      },
    }
  );

  const dayColCount = monthDays.length * 2;
  const firstDayColNum = 3;
  const lastDayColNum = 2 + dayColCount;
  const totalAbsColNum = lastDayColNum + 1;
  const totalLateColNum = lastDayColNum + 2;
  const pctColNum = lastDayColNum + 3;
  const hiddenMassarColNum = lastDayColNum + 4;

  // Set column widths
  worksheet.getColumn(1).width = 5.5; // ر.ت
  worksheet.getColumn(2).width = 23; // أسماء التلاميذ
  for (let c = firstDayColNum; c <= lastDayColNum; c++) {
    worksheet.getColumn(c).width = 3.5;
  }
  worksheet.getColumn(totalAbsColNum).width = 10;
  worksheet.getColumn(totalLateColNum).width = 9;
  worksheet.getColumn(pctColNum).width = 9;
  const massarCol = worksheet.getColumn(hiddenMassarColNum);
  massarCol.width = 14;
  massarCol.hidden = true;

  // ==========================================================
  // 1. OFFICIAL MOROCCAN HEADER (Rows 1..4) WITH CENTERED EMBLEM
  // ==========================================================
  const rightEndCol = Math.max(4, Math.floor(pctColNum * 0.36));
  const leftStartCol = Math.min(pctColNum - 2, Math.ceil(pctColNum * 0.65));
  const centerStartCol = rightEndCol + 1;
  const centerEndCol = leftStartCol - 1;

  for (let r = 1; r <= 4; r++) {
    worksheet.getRow(r).height = r === 4 ? 22 : 18;
    worksheet.mergeCells(r, 1, r, rightEndCol);
    worksheet.mergeCells(r, leftStartCol, r, pctColNum);
  }
  // Center logo spans Rows 1..3; Title spans Row 4
  worksheet.mergeCells(1, centerStartCol, 3, centerEndCol);
  worksheet.mergeCells(4, centerStartCol, 4, centerEndCol);

  const rightLines = [
    'المملكة المغربية',
    'وزارة التربية الوطنية والتعليم الأولي والرياضة',
    schoolInfo.academy || 'الأكاديمية الجهوية للتربية والتكوين',
    `${schoolInfo.directorate || ''} — ${schoolInfo.institution || ''}`.replace(/^ — | — $/g, ''),
  ];
  const leftLines = [
    'ⵜⴰⴳⵍⴷⵉⵜ ⵏ ⵍⵎⵖⵔⵉⴱ',
    'ⵜⴰⵎⴰⵡⴰⵙⵜ ⵏ ⵓⵙⴳⵎⵉ ⴰⵏⴰⵎⵓⵔ ⴷ ⵓⵙⵙⵍⵎⴷ ⴰⵎⵣⵡⴰⵔⵓ ⴷ ⵜⵓⵏⵏⵓⵏⵜ',
    `شهر: ${monthLabel} · الموسم الدراسي: ${schoolInfo.academicYear}`,
    `عدد تلاميذ القسم: ${students.length} تلميذ(ة)`,
  ];

  for (let r = 1; r <= 4; r++) {
    const rCell = worksheet.getCell(r, 1);
    rCell.value = rightLines[r - 1];
    rCell.font = {
      name: 'Arial',
      size: r <= 2 ? 10 : 9,
      bold: r <= 2 || r === 4,
      color: { argb: r === 4 ? 'FF7E2822' : 'FF0F172A' },
    };
    rCell.alignment = { horizontal: 'right', vertical: 'middle' };

    const lCell = worksheet.getCell(r, leftStartCol);
    lCell.value = leftLines[r - 1];
    lCell.font = {
      name: 'Arial',
      size: r <= 2 ? 9 : 9.5,
      bold: r >= 3,
      color: { argb: r <= 2 ? 'FF1E3A8A' : 'FF0F172A' },
    };
    lCell.alignment = { horizontal: 'left', vertical: 'middle' };
  }

  // Center title right under the centered crest
  const titleCell = worksheet.getCell(4, centerStartCol);
  titleCell.value = `السجل الشهري للغياب والتأخرات — قسم: ${selectedClass}`;
  titleCell.font = {
    name: 'Arial',
    size: 11.5,
    bold: true,
    color: { argb: 'FF7E2822' },
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };

  // Soft decorative banner background on Rows 1..4
  for (let r = 1; r <= 4; r++) {
    for (let c = 1; c <= pctColNum; c++) {
      const cell = worksheet.getCell(r, c);
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFAF8F5' },
      };
      if (r === 4) {
        cell.border = {
          bottom: { style: 'medium', color: { argb: 'FFA4463F' } },
        };
      }
    }
  }

  // Embed Official Emblem PNG right in the center (Rows 1..3)
  const emblemBase64 = await getEmblemPngBase64(schoolInfo.logo);
  if (emblemBase64) {
    const imgId = workbook.addImage({
      base64: emblemBase64,
      extension: 'png',
    });
    const centerMidCol0Based =
      centerStartCol - 1 + (centerEndCol - centerStartCol + 1) / 2;
    worksheet.addImage(imgId, {
      tl: { col: Math.max(0, centerMidCol0Based - 1.45), row: 0.12 },
      ext: { width: 72, height: 56 },
    });
  }

  // Row 5: Thin spacer
  worksheet.getRow(5).height = 7;

  // ==========================================================
  // 2. TWO-ROW TABLE HEADER (Rows 6 & 7)
  // ==========================================================
  const headerRow1 = worksheet.getRow(6);
  const headerRow2 = worksheet.getRow(7);
  headerRow1.height = 28;
  headerRow2.height = 17;

  // Vertical merges for fixed & summary columns
  worksheet.mergeCells(6, 1, 7, 1);
  worksheet.mergeCells(6, 2, 7, 2);
  worksheet.mergeCells(6, totalAbsColNum, 7, totalAbsColNum);
  worksheet.mergeCells(6, totalLateColNum, 7, totalLateColNum);
  worksheet.mergeCells(6, pctColNum, 7, pctColNum);
  worksheet.mergeCells(6, hiddenMassarColNum, 7, hiddenMassarColNum);

  const styleMainHeaderCell = (
    cell: ExcelJS.Cell,
    text: string,
    bgArgb: string,
    fgArgb = 'FFFFFFFF',
    fontSize = 10
  ) => {
    cell.value = text;
    cell.font = { name: 'Arial', size: fontSize, bold: true, color: { argb: fgArgb } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = HEADER_BORDER;
  };

  styleMainHeaderCell(worksheet.getCell(6, 1), 'ر.ت', 'FF7E2822', 'FFFFFFFF', 9.5);
  styleMainHeaderCell(worksheet.getCell(6, 2), 'أسماء التلاميذ', 'FF7E2822', 'FFFFFFFF', 10.5);
  styleMainHeaderCell(worksheet.getCell(6, totalAbsColNum), 'عدد الغياب\n(نصف يوم)', 'FF991B1B', 'FFFFFFFF', 9);
  styleMainHeaderCell(worksheet.getCell(6, totalLateColNum), 'التأخرات', 'FFB45309', 'FFFFFFFF', 9.5);
  styleMainHeaderCell(worksheet.getCell(6, pctColNum), 'النسبة %', 'FF1E293B', 'FFFFFFFF', 9.5);
  worksheet.getCell(6, hiddenMassarColNum).value = 'رقم مسار';

  monthDays.forEach((wd, idx) => {
    const amCol = firstDayColNum + idx * 2;
    const pmCol = amCol + 1;
    worksheet.mergeCells(6, amCol, 6, pmCol);

    const dayHeaderCell = worksheet.getCell(6, amCol);
    dayHeaderCell.value = `${wd.day}\n${wd.shortWeekday}`;
    dayHeaderCell.font = {
      name: 'Arial',
      size: 8.5,
      bold: true,
      color: { argb: wd.isWeekend ? 'FF334155' : 'FFFFFFFF' },
    };
    dayHeaderCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: wd.isWeekend ? 'FFCBD5E1' : 'FFA4463F' },
    };
    dayHeaderCell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    dayHeaderCell.border = {
      top: { style: 'medium', color: DARK_BORDER_COLOR },
      left: { style: 'thin', color: DARK_BORDER_COLOR },
      bottom: { style: 'thin', color: DARK_BORDER_COLOR },
      right: { style: 'thin', color: DARK_BORDER_COLOR },
    };
    worksheet.getCell(6, pmCol).border = dayHeaderCell.border;

    const amSub = worksheet.getCell(7, amCol);
    const pmSub = worksheet.getCell(7, pmCol);
    [
      { c: amSub, label: 'ص' },
      { c: pmSub, label: 'م' },
    ].forEach(({ c, label }) => {
      c.value = label;
      c.font = {
        name: 'Arial',
        size: 8,
        bold: true,
        color: { argb: wd.isWeekend ? 'FF475569' : 'FF7E2822' },
      };
      c.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: wd.isWeekend ? 'FFE2E8F0' : 'FFF8ECEB' },
      };
      c.alignment = { horizontal: 'center', vertical: 'middle' };
      c.border = {
        top: { style: 'thin', color: THIN_BORDER_COLOR },
        left: { style: 'thin', color: THIN_BORDER_COLOR },
        bottom: { style: 'medium', color: DARK_BORDER_COLOR },
        right: { style: 'thin', color: THIN_BORDER_COLOR },
      };
    });
  });

  // ==========================================================
  // 3. STUDENT ROWS WITH LIVE FORMULAS & WEEKEND COLOR BANDS
  // ==========================================================
  const firstStudentRow = 8;
  const firstDayLetter = colLetter(firstDayColNum);
  const lastDayLetter = colLetter(lastDayColNum);
  const totalAbsLetter = colLetter(totalAbsColNum);
  const totalLateLetter = colLetter(totalLateColNum);

  const formatMark = (m?: 'u' | 'j' | 'l') =>
    m === 'u' ? 'غ' : m === 'j' ? 'م' : m === 'l' ? 'ت' : '';

  const applyMarkStyle = (cell: ExcelJS.Cell, mark: string, zebraBg: string) => {
    if (mark === 'غ') {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF991B1B' } };
    } else if (mark === 'م') {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } };
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF075985' } };
    } else if (mark === 'ت') {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
      cell.font = { name: 'Arial', size: 9, bold: true, color: { argb: 'FF92400E' } };
    } else {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
      cell.font = { name: 'Arial', size: 9, color: { argb: 'FF0F172A' } };
    }
  };

  let classTotalHalves = 0;
  let classTotalLates = 0;

  students.forEach((s, idx) => {
    const r = firstStudentRow + idx;
    const row = worksheet.getRow(r);
    row.height = 20;
    const zebraBg = idx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';

    const e = entries[s.id] ?? {
      unjustifiedHalves: 0,
      justifiedHalves: 0,
      lateCount: 0,
      dailyMarks: {},
    };
    const marks = e.dailyMarks ?? {};
    const totalHalves = e.unjustifiedHalves + e.justifiedHalves;
    const lates = e.lateCount ?? 0;
    const pctRatio = totalHalves / Math.max(2, monthTotalHalfDays);

    classTotalHalves += totalHalves;
    classTotalLates += lates;

    // Col 1: Index
    const idxCell = worksheet.getCell(r, 1);
    idxCell.value = idx + 1;
    idxCell.font = { name: 'Arial', size: 9, color: { argb: 'FF475569' } };
    idxCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    idxCell.alignment = { horizontal: 'center', vertical: 'middle' };
    idxCell.border = CELL_THIN_BORDER;
    idxCell.protection = { locked: true };

    // Col 2: Student Full Name
    const nameCell = worksheet.getCell(r, 2);
    nameCell.value = `${s.lastName} ${s.firstName}`;
    nameCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF0F172A' } };
    nameCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: zebraBg } };
    nameCell.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
    nameCell.border = {
      ...CELL_THIN_BORDER,
      left: { style: 'medium', color: DARK_BORDER_COLOR },
    };
    nameCell.protection = { locked: true };

    // Day columns
    monthDays.forEach((wd, dIdx) => {
      const amCol = firstDayColNum + dIdx * 2;
      const pmCol = amCol + 1;
      const amCell = worksheet.getCell(r, amCol);
      const pmCell = worksheet.getCell(r, pmCol);

      if (wd.isWeekend) {
        [amCell, pmCell].forEach((c) => {
          c.value = '—';
          c.font = { name: 'Arial', size: 8.5, color: { argb: 'FF64748B' } };
          c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
          c.alignment = { horizontal: 'center', vertical: 'middle' };
          c.border = CELL_THIN_BORDER;
          c.protection = { locked: true };
        });
      } else {
        const amVal = formatMark(marks[`${wd.dayPadded}-AM`]);
        const pmVal = formatMark(marks[`${wd.dayPadded}-PM`]);

        [
          { cell: amCell, val: amVal },
          { cell: pmCell, val: pmVal },
        ].forEach(({ cell, val }) => {
          cell.value = val;
          cell.alignment = { horizontal: 'center', vertical: 'middle' };
          cell.border = CELL_THIN_BORDER;
          applyMarkStyle(cell, val, zebraBg);

          // ONLY attendance cells are unlocked for editing!
          cell.protection = { locked: false };
        });
      }
    });

    // Live Excel Formulas for Absences, Lates & Percentage
    const absCell = worksheet.getCell(r, totalAbsColNum);
    absCell.value = {
      formula: `COUNTIF(${firstDayLetter}${r}:${lastDayLetter}${r},"غ")+COUNTIF(${firstDayLetter}${r}:${lastDayLetter}${r},"م")`,
      result: totalHalves,
    };
    absCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF991B1B' } };
    absCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF2F2' } };
    absCell.alignment = { horizontal: 'center', vertical: 'middle' };
    absCell.border = {
      ...CELL_THIN_BORDER,
      right: { style: 'medium', color: DARK_BORDER_COLOR },
    };
    absCell.protection = { locked: true };

    const lateCell = worksheet.getCell(r, totalLateColNum);
    lateCell.value = {
      formula: `COUNTIF(${firstDayLetter}${r}:${lastDayLetter}${r},"ت")`,
      result: lates,
    };
    lateCell.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF92400E' } };
    lateCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFBEB' } };
    lateCell.alignment = { horizontal: 'center', vertical: 'middle' };
    lateCell.border = CELL_THIN_BORDER;
    lateCell.protection = { locked: true };

    const pctCell = worksheet.getCell(r, pctColNum);
    pctCell.value = {
      formula: `IF(${monthTotalHalfDays}>0,${totalAbsLetter}${r}/${monthTotalHalfDays},0)`,
      result: pctRatio,
    };
    pctCell.numFmt = '0.0%';
    pctCell.font = {
      name: 'Arial',
      size: 9.5,
      bold: true,
      color: { argb: pctRatio >= 0.15 ? 'FF991B1B' : pctRatio >= 0.08 ? 'FF92400E' : 'FF1E293B' },
    };
    pctCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: {
        argb: pctRatio >= 0.15 ? 'FFFEE2E2' : pctRatio >= 0.08 ? 'FFFEF3C7' : 'FFF1F5F9',
      },
    };
    pctCell.alignment = { horizontal: 'center', vertical: 'middle' };
    pctCell.border = CELL_THIN_BORDER;
    pctCell.protection = { locked: true };

    // Hidden Massar code for lossless re-import
    const hiddenMassarCell = worksheet.getCell(r, hiddenMassarColNum);
    hiddenMassarCell.value = s.massarCode;
    hiddenMassarCell.protection = { locked: true };
  });

  // Add Conditional Formatting so manual edits inside Excel auto-highlight in color
  if (students.length > 0 && dayColCount > 0) {
    const lastStudentRow = firstStudentRow + students.length - 1;
    const matrixRef = `${firstDayLetter}${firstStudentRow}:${lastDayLetter}${lastStudentRow}`;
    worksheet.addConditionalFormatting({
      ref: matrixRef,
      rules: [
        {
          type: 'cellIs',
          operator: 'equal',
          priority: 1,
          formulae: ['"غ"'],
          style: {
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } },
            font: { bold: true, color: { argb: 'FF991B1B' } },
          },
        },
        {
          type: 'cellIs',
          operator: 'equal',
          priority: 2,
          formulae: ['"م"'],
          style: {
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE0F2FE' } },
            font: { bold: true, color: { argb: 'FF075985' } },
          },
        },
        {
          type: 'cellIs',
          operator: 'equal',
          priority: 3,
          formulae: ['"ت"'],
          style: {
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } },
            font: { bold: true, color: { argb: 'FF92400E' } },
          },
        },
      ],
    });
  }

  // ==========================================================
  // 4. FOOTER TOTALS ROW + OFFICIAL SIGNATURES
  // ==========================================================
  const lastStudentRow = Math.max(firstStudentRow, firstStudentRow + students.length - 1);
  const footerRowNum = firstStudentRow + students.length;
  const footerRow = worksheet.getRow(footerRowNum);
  footerRow.height = 24;

  worksheet.mergeCells(footerRowNum, 1, footerRowNum, 2);
  if (dayColCount > 0) {
    worksheet.mergeCells(footerRowNum, firstDayColNum, footerRowNum, lastDayColNum);
  }

  const totalLabelCell = worksheet.getCell(footerRowNum, 1);
  totalLabelCell.value = `مجموع القسم (${students.length} تلميذ)`;
  totalLabelCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const legendCell = worksheet.getCell(footerRowNum, firstDayColNum);
  legendCell.value =
    'الرموز: غ (غياب غير مبرر) · م (غياب مبرر) · ت (تأخر) · (—) السبت والأحد عطلة';
  legendCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const possibleClassHalves = Math.max(2, students.length * monthTotalHalfDays);
  const classPctRatio = classTotalHalves / possibleClassHalves;

  const footAbsCell = worksheet.getCell(footerRowNum, totalAbsColNum);
  footAbsCell.value =
    students.length > 0
      ? {
          formula: `SUM(${totalAbsLetter}${firstStudentRow}:${totalAbsLetter}${lastStudentRow})`,
          result: classTotalHalves,
        }
      : 0;
  footAbsCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const footLateCell = worksheet.getCell(footerRowNum, totalLateColNum);
  footLateCell.value =
    students.length > 0
      ? {
          formula: `SUM(${totalLateLetter}${firstStudentRow}:${totalLateLetter}${lastStudentRow})`,
          result: classTotalLates,
        }
      : 0;
  footLateCell.alignment = { horizontal: 'center', vertical: 'middle' };

  const footPctCell = worksheet.getCell(footerRowNum, pctColNum);
  footPctCell.value =
    students.length > 0
      ? {
          formula: `IF(${possibleClassHalves}>0,${totalAbsLetter}${footerRowNum}/${possibleClassHalves},0)`,
          result: classPctRatio,
        }
      : 0;
  footPctCell.numFmt = '0.00%';
  footPctCell.alignment = { horizontal: 'center', vertical: 'middle' };

  for (let c = 1; c <= pctColNum; c++) {
    const cell = worksheet.getCell(footerRowNum, c);
    cell.font = {
      name: 'Arial',
      size: c === firstDayColNum ? 8.5 : 9.5,
      bold: true,
      color: { argb: c === totalAbsColNum ? 'FF991B1B' : 'FF0F172A' },
    };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } };
    cell.border = {
      top: { style: 'medium', color: DARK_BORDER_COLOR },
      left: { style: 'thin', color: DARK_BORDER_COLOR },
      bottom: { style: 'medium', color: DARK_BORDER_COLOR },
      right: { style: 'thin', color: DARK_BORDER_COLOR },
    };
  }

  // Official Signatures Block below table
  const sigRowNum = footerRowNum + 2;
  worksheet.getRow(sigRowNum).height = 24;
  worksheet.mergeCells(sigRowNum, 1, sigRowNum, rightEndCol);
  worksheet.mergeCells(sigRowNum, leftStartCol, sigRowNum, pctColNum);

  const rightSig = worksheet.getCell(sigRowNum, 1);
  rightSig.value = `توقيع وخاتم الحارس العام للخارجية: ${schoolInfo.supervisorName || '.......................'}`;
  rightSig.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
  rightSig.alignment = { horizontal: 'right', vertical: 'middle' };

  const leftSig = worksheet.getCell(sigRowNum, leftStartCol);
  leftSig.value = `توقيع وخاتم مدير(ة) المؤسسة: ${schoolInfo.directorName || '.......................'}`;
  leftSig.font = { name: 'Arial', size: 9.5, bold: true, color: { argb: 'FF1E293B' } };
  leftSig.alignment = { horizontal: 'left', vertical: 'middle' };

  // ==========================================================
  // 5. HELPER SHEET: دليل التعبئة
  // ==========================================================
  const guideSheet = workbook.addWorksheet('دليل_التعبئة', {
    views: [{ rightToLeft: true }],
  });
  guideSheet.getColumn(1).width = 18;
  guideSheet.getColumn(2).width = 54;
  guideSheet.addRow(['الرمز في Excel', 'المعنى والتأثير التلقائي']);
  guideSheet.getRow(1).eachCell((cell) => {
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF7E2822' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  });
  [
    ['غ', 'غياب غير مبرر (نصف يوم) — تُحسب وتُلوّن بالأحمر تلقائياً'],
    ['م', 'غياب مبرر (نصف يوم) — تُحسب وتُلوّن بالأزرق تلقائياً'],
    ['ت', 'تأخر — يُحسب في عمود التأخرات ويُلوّن بالأصفر تلقائياً'],
    ['(خانة فارغة)', 'التلميذ حاضر في تلك الفترة'],
    ['—', 'عطلة نهاية الأسبوع (السبت والأحد) — لا دراسة'],
    ['إعادة الاستيراد', 'احفظ الملف بعد التعبئة ثم اضغط زر «استيراد Excel» داخل التطبيق لتحديث السجل فوراً'],
  ].forEach((r) => {
    const row = guideSheet.addRow(r);
    row.eachCell((cell, colNumber) => {
      cell.font = { name: 'Arial', size: 10, bold: colNumber === 1 };
      cell.alignment = { horizontal: colNumber === 1 ? 'center' : 'right', vertical: 'middle' };
      cell.border = CELL_THIN_BORDER;
    });
  });

  // Apply Sheet Protection if enabled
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
    await guideSheet.protect('1234', {
      selectLockedCells: true,
      selectUnlockedCells: true,
    });
  }

  // Trigger Download with XML protection
  const rawBuffer = await workbook.xlsx.writeBuffer();
  const blob = await applyXmlSheetProtectionToBuffer(rawBuffer, EXCEL_PROTECTION_ENABLED);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeClass = (selectedClass || 'القسم').replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '_');
  a.href = url;
  a.download = EXCEL_PROTECTION_ENABLED
    ? `السجل_الشهري_للغياب_المحمي_${safeClass}_${monthLabel}.xlsx`
    : `السجل_الشهري_للغياب_${safeClass}_${monthLabel}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
