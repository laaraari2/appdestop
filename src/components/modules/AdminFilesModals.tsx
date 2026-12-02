import React, { useMemo, useState, useRef } from 'react';
import { Plus, Printer, Trash2, CheckCircle2, Edit, X, RotateCcw } from 'lucide-react';
import type { EntryPermission, FileRequest, FileTransfer, SchoolInfo, Student } from '../../types/school';
import { printDocument, exportElementToPdf, triggerDirectBrowserPrint } from '../../utils/printUtils';
import { MOROCCAN_MINISTRY_EMBLEM_DATA_URL } from '../../utils/moroccanEmblem';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface SlipStudentRow {
  num: number;
  name: string;
  massarCode: string;
  level: string;
  notes?: string;
}

/* النموذج الإداري المغربي: ورقة واحدة A4 (طلب فردي أو طلب جماعي - نسختان بالعرض أو صفحة كاملة) */
export const DualSlipPrintModal: React.FC<{
  type: 'request' | 'transfer';
  primaryRecord: FileRequest | FileTransfer;
  allRecords: (FileRequest | FileTransfer)[];
  students?: Student[];
  schoolInfo: SchoolInfo;
  onClose: () => void;
}> = ({ type, primaryRecord, allRecords, schoolInfo, onClose }) => {
  const isReq = type === 'request';
  const reqRec = isReq ? (primaryRecord as FileRequest) : null;
  const trnRec = !isReq ? (primaryRecord as FileTransfer) : null;

  // خيارات: طلب فردي أم جماعي
  const [requestScope, setRequestScope] = useState<'individual' | 'group'>('individual');
  // خيارات شكل الورقة: نسختان في ورقة بالعرض أم ورقة كاملة بالطول (كلاهما ورقة A4 واحدة)
  const [layoutFormat, setLayoutFormat] = useState<'dual_landscape' | 'full_page'>('dual_landscape');

  const now = new Date();
  const defaultDate = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;

  const defaultSchool = isReq ? reqRec?.originSchool || '' : trnRec?.destinationSchool || '';
  const defaultDirectorate = isReq ? reqRec?.originDirectorate || '' : trnRec?.destinationDirectorate || '';

  const [targetSchool, setTargetSchool] = useState(defaultSchool);
  const [targetDirectorate, setTargetDirectorate] = useState(defaultDirectorate || 'مراكش');
  const [targetAcademy, setTargetAcademy] = useState('مراكش الحوز');
  const normalizeDocumentDate = (value: string | undefined) => {
    if (!value) return defaultDate;
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(value);
    if (isoMatch) {
      return `${isoMatch[3].padStart(2, '0')}/${isoMatch[2].padStart(2, '0')}/${isoMatch[1]}`;
    }
    return value;
  };
  const [dateStr, setDateStr] = useState(normalizeDocumentDate(reqRec?.requestDate || trnRec?.sendDate));
  const [requestNum, setRequestNum] = useState(reqRec?.requestNumber || '-');
  const [dispatchNum, setDispatchNum] = useState(trnRec?.dispatchNumber || '');

  // السنة الدراسية للخانة المؤطرة
  const yearStr = useMemo(() => {
    if (schoolInfo.academicYear && schoolInfo.academicYear.includes('/')) {
      return schoolInfo.academicYear.split('/')[0].trim();
    }
    return String(now.getFullYear());
  }, [schoolInfo.academicYear, now]);

  // التلميذ الأساسي المحدد
  const initialStudentRow: SlipStudentRow = useMemo(
    () => ({
      num: 1,
      name: primaryRecord.studentName,
      massarCode: primaryRecord.massarCode,
      level: primaryRecord.className,
      notes: '',
    }),
    [primaryRecord]
  );

  // البحث عن تلاميذ آخرين مسجلين لنفس المؤسسة
  const otherMatchingStudents = useMemo(() => {
    const list: SlipStudentRow[] = [];
    allRecords.forEach((r) => {
      if (r.id === primaryRecord.id) return;
      const school = isReq ? (r as FileRequest).originSchool : (r as FileTransfer).destinationSchool;
      if (school && school.trim().toLowerCase() === defaultSchool.trim().toLowerCase()) {
        list.push({
          num: list.length + 2,
          name: r.studentName,
          massarCode: r.massarCode,
          level: r.className,
          notes: '',
        });
      }
    });
    return list;
  }, [allRecords, primaryRecord.id, isReq, defaultSchool]);

  const [selectedOtherIds, setSelectedOtherIds] = useState<number[]>(
    otherMatchingStudents
      .map((_, idx) => idx)
      .slice(0, !isReq ? (layoutFormat === 'dual_landscape' ? 3 : 7) : 3)
  );

  // دمج التلاميذ المفعلين بحسب ما إذا كان الطلب فردياً أو جماعياً
  const activeStudents: SlipStudentRow[] = useMemo(() => {
    if (requestScope === 'individual') {
      return [initialStudentRow];
    }
    const combined: SlipStudentRow[] = [initialStudentRow];
    selectedOtherIds.forEach((idx) => {
      if (otherMatchingStudents[idx]) {
        combined.push(otherMatchingStudents[idx]);
      }
    });
    return combined.map((s, idx) => ({ ...s, num: idx + 1 }));
  }, [requestScope, initialStudentRow, selectedOtherIds, otherMatchingStudents]);

  // تعبئة الجدول بالأسطر لمطابقة النموذج (4 أسطر كحد أدنى)
  const displayRows: SlipStudentRow[] = useMemo(() => {
    const maxRows = !isReq
      ? (layoutFormat === 'dual_landscape' ? 4 : (requestScope === 'individual' ? 1 : 8))
      : (layoutFormat === 'full_page' ? (requestScope === 'individual' ? 1 : 4) : 4);
    const minRows = maxRows;
    const rows = [...activeStudents];
    while (rows.length < minRows) {
      rows.push({
        num: rows.length + 1,
        name: '',
        massarCode: '',
        level: '',
        notes: '',
      });
    }
    return rows.slice(0, maxRows);
  }, [activeStudents, layoutFormat, requestScope, isReq]);

  const sheetRef = useRef<HTMLDivElement>(null);
  const isLandscape = layoutFormat === 'dual_landscape';
  const maximumPrintableStudents = !isReq
    ? (isLandscape ? 4 : (requestScope === 'individual' ? 1 : 8))
    : (layoutFormat === 'full_page' ? (requestScope === 'individual' ? 1 : 4) : 4);

  const handlePrint = () => {
    if (!sheetRef.current) return;
    if (typeof window !== 'undefined' && window.mouainDesktop?.print) {
      window.mouainDesktop.print({
        landscape: isLandscape,
        html: sheetRef.current.outerHTML,
      });
    } else {
      triggerDirectBrowserPrint(isLandscape, sheetRef.current.outerHTML);
    }
  };

  const handleExportPdf = () => {
    if (!sheetRef.current) return;
    const scopeName = requestScope === 'individual' ? `فردي_${primaryRecord.studentName}` : `جماعي_${targetSchool || 'مؤسسة'}`;
    const title = isReq ? `طلب_ملف_${scopeName}` : `إرسال_ملف_${scopeName}`;
    void exportElementToPdf(sheetRef.current, title, { landscape: isLandscape });
  };

  // 1. عرض النصف الواحد (المستعمل في النسختين بالعرض)
  const renderSlip = (slipKey: string) => (
    <div
      key={slipKey}
      className={`${!isReq ? 'transfer-slip' : ''} border-2 border-black p-3 bg-white text-black flex flex-col justify-between`}
      style={{
        boxSizing: 'border-box',
        minHeight: '190mm',
        maxHeight: '194mm',
        height: '100%',
        overflow: 'hidden',
        fontFamily: "'Cairo', 'Tajawal', Tahoma, Arial, sans-serif",
      }}
    >
      {/* 1. الهيدر الرسمي (اليمين: الوزارة والأكاديمية، الوسط: اللوجو والشعار، اليسار: التاريخ) */}
      <div className={`grid grid-cols-3 gap-1.5 items-center border-b ${!isReq ? 'border-[#1f3d32] pb-1.5' : 'border-black pb-1.5'} text-black`}>
        {/* Right (اليمين): المملكة، الوزارة، الأكاديمية، المديرية */}
        <div className="text-right text-[8.5px] font-bold leading-tight">
          <div className="text-[10px] font-black text-black">المملكة المغربية</div>
          <div className="text-[7.5px] font-extrabold text-black leading-tight">
            وزارة التربية الوطنية
            <br />
            والتعليم الأولي والرياضة
          </div>
          <div className="mt-0.5">
            الأكاديمية الجهوية للتربية والتكوين جهة : <span className="font-extrabold">{schoolInfo.academy || 'الدار البيضاء - سطات'}</span>
          </div>
          <div>
            المديرية الإقليمية : <span className="font-extrabold">{schoolInfo.directorate ? (schoolInfo.directorate.includes('إقليم') ? schoolInfo.directorate : `إقليم: ${schoolInfo.directorate}`) : 'إقليم: الرباط'}</span>
          </div>
          <div className="text-[10px] font-black text-black mt-0.5">
            {schoolInfo.institution || '............................'}
          </div>
        </div>

        {/* Center (الوسط): اللوجو والشعار الرسمي فقط */}
        <div className="flex flex-col items-center justify-center text-center">
          <img
            src={schoolInfo.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
            alt="شعار المملكة"
            className="h-10 w-auto object-contain"
          />
        </div>

        {/* Left (اليسار): التاريخ فقط بدون المدينة */}
        <div className="text-left text-[9px] font-bold self-start pt-1">
          <div className="text-[10px] font-extrabold text-black">
            في : {dateStr}
          </div>
        </div>
      </div>

      {/* 2. بلوك التوجيه الإداري موسط في الوسط تماماً */}
      <div className="text-center font-bold text-black border-b border-black/70 py-1.5 space-y-0.5">
        <div className="text-[10px] font-black">
          من السيد مدير : <span className="font-extrabold">{schoolInfo.institution || '............................'}</span>
        </div>
        <div className="text-[10px] font-black">
          إلى السيد(ة) مدير(ة) : <span className="font-extrabold">{targetSchool || '............................'}</span>
        </div>
        <div className="text-[9px] font-black pt-0.5">
          تحت إشراف السيد المدير الإقليمي لمديرية {targetDirectorate || '................'}
        </div>
      </div>

      {/* أرقام المراسلة فوق الموضوع */}
      <div className="flex justify-between items-center text-[9px] font-bold text-black px-1 pt-1">
        <div>
          <div>طلب رقم : <span className="font-bold">{requestNum || `${dispatchNum || '172'}/${yearStr}`}</span></div>
          <div>رقم الإرسال : <span className="font-bold">{dispatchNum || '....................'}</span></div>
        </div>
      </div>

      {/* 3. Subject & Greeting: الموضوع والتحية (فردي أو جماعي) */}
      <div className="space-y-0.5 text-right px-1 pt-0.5">
        <div className="font-black text-[11px]">
          {isReq
            ? (requestScope === 'individual' ? 'الموضوع : طلب ملف مدرسي .' : 'الموضوع : طلب الملفات المدرسية .')
            : (requestScope === 'individual' ? 'الموضوع : إرسال ملف مدرسي .' : 'الموضوع : إرسال الملفات المدرسية .')}
        </div>
        <div className="font-bold text-[10px]">
          سلام تام بوجود مولانا الإمام ،
        </div>
        <div className="text-[9.5px] font-semibold">
          {isReq
            ? (requestScope === 'individual'
                ? 'وبعد، يشرفني أن أطلب منكم موافاتي بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة.'
                : 'وبعد، يشرفني أن أطلب منكم موافاتي بالملفات المدرسية للتلاميذ الآتية أسماؤهم أسفله، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة.')
            : (requestScope === 'individual'
                ? 'وبعد، يشرفني أن أبعث إليكم بالملف المدرسي للتلميذ(ة) الآتية بياناته(ا) أسفله :'
                : 'وبعد، يشرفني أن أبعث إليكم بالملفات المدرسية للتلاميذ الآتية أسماؤهم أسفله :')}
        </div>
      </div>

      {/* 4. Table of Students: جدول التلاميذ */}
      <div className="my-1 transfer-sheet-table">
        <table className={`${!isReq ? 'border-[#1f1f1f]' : 'border-black'} w-full border-collapse border-2 text-center text-[9.5px]`}>
          <thead>
            <tr className={`${!isReq ? 'bg-[#eef1ef]' : 'bg-slate-200'} border-b-2 border-black font-extrabold`}>
              <th className="border border-black p-1 w-7">ر.ت</th>
              <th className="border border-black p-1 text-right pr-2">الاسم الكامل</th>
              <th className="border border-black p-1 w-20">رقم مسار</th>
              <th className="border border-black p-1 w-24">المستوى</th>
              <th className="border border-black p-1 w-16">ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row, idx) => (
              <tr key={idx} className="border-b border-black" style={{ height: '7mm' }}>
                <td className="border border-black p-1 font-bold">{row.name ? row.num : '\u00A0'}</td>
                <td className="border border-black p-1 font-bold text-right pr-2">{row.name || '\u00A0'}</td>
                <td className="border border-black p-1 font-mono">{row.massarCode || '\u00A0'}</td>
                <td className="border border-black p-1">{row.level || '\u00A0'}</td>
                <td className="border border-black p-1 text-slate-500">{row.notes || '\u00A0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 5. Footer & Signatures: التوقيعات والخاتم */}
      <div className="pt-2 mouain-official-footer">
        <div className="text-center font-bold text-[10px] mb-2">
          وتقبلوا فائق التقدير والاحترام .
        </div>
        <div className="flex justify-between items-start px-6 pt-1 text-[10px] font-extrabold">
          <div>توقيع رئيس المؤسسة :</div>
          <div>توقيع الحارس العام :</div>
        </div>
        <div className="h-6"></div>
      </div>
    </div>
  );

  // 2. عرض الصفحة الكاملة A4 بالطول (ورقة واحدة A4 كاملة)
  const renderFullPage = () => (
    <div
      className={`${!isReq ? 'transfer-sheet-full' : ''} border-2 border-black p-5 sm:p-7 bg-white text-black flex flex-col justify-between`}
      style={{
        boxSizing: 'border-box',
        minHeight: '265mm',
        maxHeight: '275mm',
        height: '100%',
        overflow: 'hidden',
        fontFamily: "'Cairo', 'Tajawal', Tahoma, Arial, sans-serif",
      }}
    >
      {/* 1. Header (اليمين: الوزارة والأكاديمية، الوسط: اللوجو، اليسار: التاريخ) */}
      <div className={`grid grid-cols-3 gap-3 items-center border-b-2 ${!isReq ? 'border-[#1f3d32] pb-3' : 'border-black pb-3'} text-black`}>
        {/* Right (اليمين): المملكة، الوزارة، الأكاديمية، المديرية */}
        <div className="text-right text-xs font-bold leading-tight">
          <div className="text-sm font-black text-black">المملكة المغربية</div>
          <div className="text-[10px] font-extrabold text-black leading-tight">
            وزارة التربية الوطنية والتعليم الأولي والرياضة
          </div>
          <div className="mt-1">
            الأكاديمية الجهوية للتربية والتكوين جهة : <span className="font-extrabold">{schoolInfo.academy || 'الدار البيضاء - سطات'}</span>
          </div>
          <div>
            المديرية الإقليمية : <span className="font-extrabold">{schoolInfo.directorate ? (schoolInfo.directorate.includes('إقليم') ? schoolInfo.directorate : `إقليم: ${schoolInfo.directorate}`) : 'إقليم: الرباط'}</span>
          </div>
          <div className="text-sm font-black text-black mt-1">
            {schoolInfo.institution || '............................'}
          </div>
        </div>

        {/* Center (الوسط): اللوجو والشعار الرسمي فقط */}
        <div className="flex flex-col items-center justify-center text-center">
          <img
            src={schoolInfo.logo || MOROCCAN_MINISTRY_EMBLEM_DATA_URL}
            alt="شعار المملكة"
            className="h-16 w-auto object-contain"
          />
        </div>

        {/* Left (اليسار): التاريخ فقط بدون المدينة */}
        <div className="text-left text-xs font-bold self-start pt-2">
          <div className="text-sm font-extrabold text-black">
            في : {dateStr}
          </div>
        </div>
      </div>

      {/* 2. بلوك التوجيه الإداري موسط في الوسط تماماً */}
      <div className="text-center font-bold text-black border-b-2 border-black/60 py-3 space-y-1">
        <div className="text-base font-black">
          من السيد مدير : <span className="font-extrabold">{schoolInfo.institution || '............................'}</span>
        </div>
        <div className="text-base font-black">
          إلى السيد(ة) مدير(ة) : <span className="font-extrabold">{targetSchool || '............................'}</span>
        </div>
        <div className="text-sm font-black pt-1">
          تحت إشراف السيد المدير الإقليمي لمديرية {targetDirectorate || '................'}
        </div>
      </div>

      {/* أرقام المراسلة فوق الموضوع */}
      <div className="flex justify-between items-center text-xs font-bold text-black px-2 pt-2">
        <div>
          <div>طلب رقم : <span className="font-extrabold">{requestNum || `${dispatchNum || '172'}/${yearStr}`}</span></div>
          <div>رقم الإرسال : <span className="font-extrabold">{dispatchNum || '....................'}</span></div>
        </div>
      </div>

      {/* Subject & Greeting */}
      <div className="space-y-1.5 text-right px-2 pt-2">
        <div className="font-black text-sm">
          {isReq
            ? (requestScope === 'individual' ? 'الموضوع : طلب ملف مدرسي .' : 'الموضوع : طلب الملفات المدرسية .')
            : (requestScope === 'individual' ? 'الموضوع : إرسال ملف مدرسي .' : 'الموضوع : إرسال الملفات المدرسية .')}
        </div>
        <div className="font-bold text-xs">
          سلام تام بوجود مولانا الإمام ،
        </div>
        <div className="text-xs font-semibold">
          {isReq
            ? (requestScope === 'individual'
                ? 'وبعد، يشرفني أن أطلب منكم موافاتي بالملف المدرسي الكامل للتلميذ(ة) المبين(ة) بياناته(ا) أدناه، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة.'
                : 'وبعد، يشرفني أن أطلب منكم موافاتي بالملفات المدرسية للتلاميذ الآتية أسماؤهم أدناه، وذلك قصد استكمال الإجراءات الإدارية والتربوية اللازمة.')
            : (requestScope === 'individual'
                ? 'وبعد، يشرفني أن أبعث إليكم بالملف المدرسي للتلميذ(ة) الآتية بياناته(ا) أدناه :'
                : 'وبعد، يشرفني أن أبعث إليكم بالملفات المدرسية للتلاميذ الآتية أسماؤهم أدناه :')}
        </div>
      </div>

      {/* Table of Students */}
      <div className="my-2 transfer-sheet-table">
        <table className={`${!isReq ? 'border-[#1f1f1f]' : 'border-black'} w-full border-collapse border-2 text-center text-xs`}>
          <thead>
            <tr className={`${!isReq ? 'bg-[#eef1ef]' : 'bg-slate-200'} border-b-2 border-black font-extrabold`}>
              <th className="border border-black p-2 w-10">ر.ت</th>
              <th className="border border-black p-2 text-right pr-3">الاسم الكامل</th>
              <th className="border border-black p-2 w-32">رقم مسار</th>
              <th className="border border-black p-2 w-36">المستوى</th>
              <th className="border border-black p-2 w-28">ملاحظات</th>
            </tr>
          </thead>
          <tbody>
            {displayRows.map((row, idx) => (
              <tr key={idx} className="border-b border-black" style={{ height: '11mm' }}>
                <td className="border border-black p-2 font-bold">{row.name ? row.num : '\u00A0'}</td>
                <td className="border border-black p-2 font-bold text-right pr-3">{row.name || '\u00A0'}</td>
                <td className="border border-black p-2 font-mono">{row.massarCode || '\u00A0'}</td>
                <td className="border border-black p-2">{row.level || '\u00A0'}</td>
                <td className="border border-black p-2 text-slate-500">{row.notes || '\u00A0'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer & Signatures */}
      <div className="pt-4 mouain-official-footer">
        <div className="text-center font-bold text-xs mb-4">
          وتقبلوا فائق التقدير والاحترام .
        </div>
        <div className="flex justify-between items-start px-12 pt-2 text-xs font-extrabold">
          <div>توقيع رئيس المؤسسة :</div>
          <div>توقيع الحارس العام :</div>
        </div>
        <div className="h-10"></div>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <style>{`
        @page {
          size: ${isLandscape ? 'A4 landscape' : 'A4 portrait'};
          margin: ${isLandscape ? '4mm' : '6mm'};
        }
        @media print {
          body * {
            visibility: hidden !important;
          }
          #single-page-sheet, #single-page-sheet * {
            visibility: visible !important;
          }
          #single-page-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            page-break-after: avoid !important;
            page-break-inside: avoid !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="flex flex-col lg:flex-row items-start gap-4 max-w-[1420px] w-full my-auto">
        {/* الشريط الجانبي الأيسر للتحكم والخيارات */}
        <div className="no-print bg-amber-400 border-2 border-amber-500 rounded-lg p-3.5 flex flex-col gap-2.5 shadow-xl w-full lg:w-56 shrink-0 text-slate-900">
          <button
            type="button"
            onClick={onClose}
            className="flex flex-col items-center justify-center p-2 bg-amber-100 hover:bg-amber-200 border-2 border-blue-900 rounded-lg text-blue-950 font-bold shadow transition-all cursor-pointer"
            title="الرجوع للقائمة"
          >
            <RotateCcw className="w-7 h-7 stroke-[2.5]" />
            <span className="text-sm font-black mt-1">عودة</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="py-2 px-2 bg-white hover:bg-slate-100 border-2 border-blue-600 rounded-lg text-blue-700 font-extrabold text-xs shadow transition-all cursor-pointer text-center"
            >
              طباعة
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              className="py-2 px-2 bg-white hover:bg-red-50 border-2 border-red-600 rounded-lg text-red-600 font-black text-xs shadow transition-all cursor-pointer text-center"
            >
              تصدير PDF
            </button>
          </div>

          {/* تبديل: طلب فردي / طلب جماعي */}
          <div className="border-t border-amber-500/80 pt-2">
            <label className="block text-[11px] font-black text-amber-950 mb-1">نوع المراسلة :</label>
            <div className="flex bg-amber-300 p-1 rounded-lg gap-1 border border-amber-500">
              <button
                type="button"
                onClick={() => setRequestScope('individual')}
                className={`flex-1 py-1 px-1.5 text-xs font-black rounded transition-all cursor-pointer ${
                  requestScope === 'individual' ? 'bg-blue-800 text-white shadow' : 'text-slate-900 hover:bg-amber-200'
                }`}
              >
                طلب فردي
              </button>
              <button
                type="button"
                onClick={() => setRequestScope('group')}
                className={`flex-1 py-1 px-1.5 text-xs font-black rounded transition-all cursor-pointer ${
                  requestScope === 'group' ? 'bg-blue-800 text-white shadow' : 'text-slate-900 hover:bg-amber-200'
                }`}
              >
                طلب جماعي
              </button>
            </div>
          </div>

          {/* تبديل: شكل الورقة (نسختان بالعرض / ورقة كاملة بالطول) */}
          <div>
            <label className="block text-[11px] font-black text-amber-950 mb-1">تنسيق ورقة A4 :</label>
            <div className="flex bg-amber-300 p-1 rounded-lg gap-1 border border-amber-500">
              <button
                type="button"
                onClick={() => {
                  setLayoutFormat('dual_landscape');
                  setSelectedOtherIds((prev) => prev.slice(0, 3));
                }}
                className={`flex-1 py-1 px-1 text-[11px] font-black rounded transition-all cursor-pointer ${
                  layoutFormat === 'dual_landscape' ? 'bg-blue-800 text-white shadow' : 'text-slate-900 hover:bg-amber-200'
                }`}
                title="نسختان متطابقتان في ورقة A4 واحدة بالعرض"
              >
                وصلان بالعرض
              </button>
              <button
                type="button"
                onClick={() => {
                  setLayoutFormat('full_page');
                  setSelectedOtherIds((prev) => prev.slice(0, isReq ? 3 : 7));
                }}
                className={`flex-1 py-1 px-1 text-[11px] font-black rounded transition-all cursor-pointer ${
                  layoutFormat === 'full_page' ? 'bg-blue-800 text-white shadow' : 'text-slate-900 hover:bg-amber-200'
                }`}
                title="ورقة واحدة A4 كاملة بالطول"
              >
                صفحة كاملة A4
              </button>
            </div>
          </div>

          {/* خيارات الضبط السريعة */}
          <div className="border-t border-amber-500/80 pt-2 space-y-1.5 text-xs">
            <div>
              <label className="block text-[10.5px] font-extrabold text-amber-950 mb-0.5">رقم الإرسال :</label>
              <input
                type="text"
                value={dispatchNum}
                onChange={(e) => setDispatchNum(e.target.value)}
                placeholder="رقم الإرسال"
                className="w-full px-2 py-1 text-xs border border-amber-600 rounded bg-white text-black font-bold"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-extrabold text-amber-950 mb-0.5">طلب رقم :</label>
              <input
                type="text"
                value={requestNum}
                onChange={(e) => setRequestNum(e.target.value)}
                placeholder="رقم الطلب"
                className="w-full px-2 py-1 text-xs border border-amber-600 rounded bg-white text-black font-bold"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-extrabold text-amber-950 mb-0.5">تاريخ المراسلة :</label>
              <input
                type="text"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                className="w-full px-2 py-1 text-xs border border-amber-600 rounded bg-white text-black font-bold"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-extrabold text-amber-950 mb-0.5">أكاديمية الجهة :</label>
              <input
                type="text"
                value={targetAcademy}
                onChange={(e) => setTargetAcademy(e.target.value)}
                placeholder="مثال: مراكش الحوز"
                className="w-full px-2 py-1 text-xs border border-amber-600 rounded bg-white text-black font-bold"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-extrabold text-amber-950 mb-0.5">المديرية الإقليمية :</label>
              <input
                type="text"
                value={targetDirectorate}
                onChange={(e) => setTargetDirectorate(e.target.value)}
                placeholder="المديرية"
                className="w-full px-2 py-1 text-xs border border-amber-600 rounded bg-white text-black font-bold"
              />
            </div>
            <div>
              <label className="block text-[10.5px] font-extrabold text-amber-950 mb-0.5">
                {isReq ? 'المؤسسة الأصلية :' : 'المؤسسة المستقبلة :'}
              </label>
              <input
                type="text"
                value={targetSchool}
                onChange={(e) => setTargetSchool(e.target.value)}
                placeholder="اسم المؤسسة"
                className="w-full px-2 py-1 text-xs border border-amber-600 rounded bg-white text-black font-bold"
              />
            </div>

            {/* قائمة التلاميذ في حال الطلب الجماعي */}
            {requestScope === 'group' && otherMatchingStudents.length > 0 && (
              <div className="border-t border-amber-500 pt-1.5">
                <span className="block text-[10.5px] font-extrabold text-amber-950 mb-1">
                  تضمين تلاميذ آخرين لنفس المؤسسة:
                </span>
                <div className="text-[9.5px] font-bold text-slate-700 mb-1">
                  الحد الأقصى للورقة: {maximumPrintableStudents} تلاميذ
                </div>
                <div className="space-y-1 max-h-24 overflow-y-auto bg-amber-200/60 p-1.5 rounded border border-amber-400">
                  {otherMatchingStudents.map((st, idx) => (
                    <label key={idx} className="flex items-center gap-1.5 text-[10px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedOtherIds.includes(idx)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedOtherIds((prev) => {
                              if (prev.includes(idx)) return prev;
                              if (1 + prev.length >= maximumPrintableStudents) return prev;
                              return [...prev, idx];
                            });
                          } else {
                            setSelectedOtherIds((prev) => prev.filter((i) => i !== idx));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="truncate">{st.name} ({st.level})</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* مساحة المعاينة: ورقة واحدة A4 حصراً */}
        <div className="flex-1 overflow-x-auto flex justify-center">
          <div
            ref={sheetRef}
            id="single-page-sheet"
            className={`bg-white p-3 shadow-2xl border-2 border-slate-300 text-black ${
              layoutFormat === 'dual_landscape' ? 'w-full max-w-[1100px]' : 'w-full max-w-[800px]'
            }`}
            style={{
              direction: 'rtl',
            }}
          >
            {layoutFormat === 'dual_landscape' ? (
              <div className="grid grid-cols-2 gap-3.5">
                {renderSlip('slip-right')}
                {renderSlip('slip-left')}
              </div>
            ) : (
              renderFullPage()
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* 5. طلب ملفات مدرسية */
export const FileRequestsModule: React.FC<{
  requests: FileRequest[];
  students?: Student[];
  initialStudent?: Student | null;
  schoolInfo: SchoolInfo;
  onAddRequest: (req: FileRequest) => void;
  onEditRequest?: (req: FileRequest) => void;
  onUpdateStatus: (id: string, status: FileRequest['status']) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}> = ({ requests, students = [], initialStudent, schoolInfo, onAddRequest, onEditRequest, onUpdateStatus, onDelete, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const availableClasses = useMemo(() => {
    const fromStudents = Array.from(new Set(students.map((s) => s.className).filter(Boolean)));
    if (fromStudents.length > 0) return fromStudents.sort();
    return [
      'جذع مشترك علوم 1',
      'جذع مشترك علوم 2',
      'جذع مشترك آداب 1',
      '1 باك علوم تجريبية 1',
      '1 باك آداب 1',
      '2 باك علوم فيزيائية 1',
      '2 باك علوم الحياة والأرض 1',
      '2 باك آداب 1',
    ];
  }, [students]);

  const arrivingStudents = useMemo(() => {
    return students.filter((s) => s.status === 'وافد');
  }, [students]);

  const [studentName, setStudentName] = useState(
    initialStudent ? `${initialStudent.lastName} ${initialStudent.firstName}`.trim() : ''
  );
  const [massarCode, setMassarCode] = useState(initialStudent?.massarCode ?? '');
  const [className, setClassName] = useState(initialStudent?.className ?? '');
  const [originSchool, setOriginSchool] = useState(initialStudent?.originSchool ?? '');
  const [originDirectorate, setOriginDirectorate] = useState('');
  const [selectedPrint, setSelectedPrint] = useState<FileRequest | null>(null);
  const [editingRequest, setEditingRequest] = useState<FileRequest | null>(null);

  React.useEffect(() => {
    if (initialStudent) {
      setStudentName(`${initialStudent.lastName} ${initialStudent.firstName}`.trim());
      setMassarCode(initialStudent.massarCode || '');
      if (initialStudent.className) setClassName(initialStudent.className);
      if (initialStudent.originSchool) setOriginSchool(initialStudent.originSchool);
    }
  }, [initialStudent]);

  React.useEffect(() => {
    if (!className && availableClasses.length > 0) {
      setClassName(availableClasses[0]);
    }
  }, [availableClasses, className]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !originSchool.trim()) return;
    onAddRequest({
      id: `REQ-${Date.now()}`,
      studentName: studentName.trim(),
      massarCode: massarCode.trim() || 'D135000000',
      className: className.trim(),
      originSchool: originSchool.trim(),
      originDirectorate: originDirectorate.trim(),
      requestDate: new Date().toISOString().slice(0, 10),
      requestNumber: `${requests.length + 170}/2026`,
      status: 'قيد الانتظار',
    });
    setStudentName('');
    setMassarCode('');
    setOriginSchool('');
  };

  return (
    <ModuleModal
      title={t('fileRequests')}
      subtitle={
        language === 'fr'
          ? 'Gestion et suivi des demandes de dossiers scolaires des élèves arrivés'
          : 'إعداد وتتبع مراسلات طلب الملفات المدرسية للتلاميذ الوافدين'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {arrivingStudents.length > 0 ? (
          <div className="no-print bg-blue-50 border border-blue-200 p-2.5 rounded flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-blue-900">
              {isFr ? 'Sélectionner un élève arrivant:' : '⚡ اختر تلميذاً وافداً لتعبئة بياناته تلقائياً:'}
            </span>
            <select
              value=""
              onChange={(e) => {
                const stu = arrivingStudents.find((s) => s.id === e.target.value);
                if (stu) {
                  setStudentName(`${stu.lastName} ${stu.firstName}`.trim());
                  setMassarCode(stu.massarCode || '');
                  if (stu.className) setClassName(stu.className);
                  if (stu.originSchool) setOriginSchool(stu.originSchool);
                }
              }}
              className="px-2.5 py-1 text-xs border border-blue-300 rounded bg-white font-semibold text-slate-800"
            >
              <option value="">{isFr ? '-- Choisir un élève arrivant --' : '-- اختر تلميذاً من لائحة الوافدين --'}</option>
              {arrivingStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName} {s.firstName} ({s.className}) {s.originSchool ? `[المؤسسة الأصلية: ${s.originSchool}]` : ''}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="no-print bg-slate-50 border border-slate-200 p-2.5 rounded text-xs text-slate-600">
            {isFr
              ? 'Aucun élève avec le statut «Arrivant» dans la liste des élèves.'
              : '📌 ملاحظة: لا يوجد تلاميذ مسجلين بحالة «وافد» في لائحة التلاميذ حالياً. تقتصر هذه القائمة على التلاميذ الوافدين فقط، أو يمكنك كتابة البيانات يدوياً أدناه.'}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white p-3.5 border border-slate-300 rounded"
        >
          <input
            type="text"
            required
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder={isFr ? "Nom complet de l'élève" : 'الاسم الكامل للتلميذ'}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <input
            type="text"
            value={massarCode}
            onChange={(e) => setMassarCode(e.target.value)}
            placeholder={isFr ? 'Code Massar' : 'رقم مسار'}
            className="px-3 py-2 text-sm border border-slate-300 rounded font-mono"
          />
          <input
            type="text"
            required
            value={originSchool}
            onChange={(e) => setOriginSchool(e.target.value)}
            placeholder={isFr ? "Établissement d'origine" : 'المؤسسة الأصلية'}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? 'Ajouter une demande' : 'إضافة طلب'}</span>
          </button>
          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="sm:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white font-semibold"
          >
            <option value="">{isFr ? 'Sélectionner la classe' : 'اختر القسم...'}</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={originDirectorate}
            onChange={(e) => setOriginDirectorate(e.target.value)}
            placeholder={isFr ? "Direction provinciale d'origine" : 'المديرية الإقليمية الأصلية'}
            className="sm:col-span-3 px-3 py-1.5 text-xs border border-slate-300 rounded"
          />
        </form>

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-100 border-b">
              <tr>
                <th className="p-2.5">{isFr ? 'N° Demande' : 'رقم الطلب'}</th>
                <th className="p-2.5">{isFr ? 'Élève' : 'التلميذ(ة)'}</th>
                <th className="p-2.5">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2.5">{isFr ? "Établissement d'origine" : 'المؤسسة الأصلية'}</th>
                <th className="p-2.5">{isFr ? 'Date' : 'التاريخ'}</th>
                <th className="p-2.5">{isFr ? 'Statut' : 'الحالة'}</th>
                <th className="p-2.5 no-print">{isFr ? 'Actions' : 'إجراءات'}</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-b hover:bg-slate-50">
                  <td className="p-2.5 font-bold tabular-nums">{r.requestNumber}</td>
                  <td className="p-2.5 font-bold">
                    {r.studentName}
                    <span className="block text-[11px] text-slate-500">{r.className}</span>
                  </td>
                  <td className="p-2.5 font-mono tabular-nums">{r.massarCode}</td>
                  <td className="p-2.5">
                    {r.originSchool} ({r.originDirectorate})
                  </td>
                  <td className="p-2.5 tabular-nums">{r.requestDate}</td>
                  <td className="p-2.5">
                    <select
                      value={r.status}
                      onChange={(e) => onUpdateStatus(r.id, e.target.value as FileRequest['status'])}
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-semibold"
                    >
                      <option value="قيد الانتظار">{isFr ? 'En attente' : 'قيد الانتظار'}</option>
                      <option value="تذكير ثانٍ">{isFr ? '2ème rappel' : 'تذكير ثانٍ'}</option>
                      <option value="تم التوصل">{isFr ? 'Reçu' : 'تم التوصل'}</option>
                    </select>
                  </td>
                  <td className="p-2.5 no-print">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedPrint(r)}
                        className="p-1.5 bg-amber-100 text-amber-900 rounded border border-amber-300 hover:bg-amber-200 cursor-pointer"
                        title={isFr ? 'Aperçu pour impression' : 'معاينة المراسلة للطباعة'}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {onEditRequest && (
                        <button
                          type="button"
                          onClick={() => setEditingRequest(r)}
                          className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                          title={isFr ? 'Modifier' : 'تعديل'}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDelete(r.id)}
                        className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                        title={isFr ? 'Supprimer' : 'حذف'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {requests.length > 0 && (
          <div className="no-print flex items-center justify-between bg-amber-50 border border-amber-200 p-2 rounded">
            <span className="text-xs font-bold text-amber-900">
              {isFr
                ? 'Imprimer le modèle officiel de demande de dossier (deux volets sur A4 paysage) :'
                : '📄 النموذج الإداري المغربي الرسمي لطلب الملفات المدرسية (نسختان متطابقتان جنباً إلى جنب في ورقة A4 بالعرض) :'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedPrint(requests[0])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold shadow cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Aperçu du modèle officiel' : 'معاينة النموذج الرسمي للطباعة'}</span>
            </button>
          </div>
        )}

        {selectedPrint && (
          <DualSlipPrintModal
            type="request"
            primaryRecord={selectedPrint}
            allRecords={requests}
            students={students}
            schoolInfo={schoolInfo}
            onClose={() => setSelectedPrint(null)}
          />
        )}
      </div>

      {/* Edit Request Modal */}
      {editingRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-md w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="font-bold text-sm text-slate-800">
                {isFr ? 'Modifier la demande de dossier' : 'تعديل طلب الملف المدرسي'}
              </h3>
              <button type="button" onClick={() => setEditingRequest(null)} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditRequest?.(editingRequest);
                setEditingRequest(null);
              }}
              className="space-y-2.5 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">{isFr ? 'Élève' : 'اسم التلميذ(ة)'}</label>
                <input
                  type="text"
                  required
                  value={editingRequest.studentName}
                  onChange={(e) => setEditingRequest({ ...editingRequest, studentName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Code Massar' : 'رقم مسار'}</label>
                  <input
                    type="text"
                    value={editingRequest.massarCode}
                    onChange={(e) => setEditingRequest({ ...editingRequest, massarCode: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Classe' : 'القسم'}</label>
                  <select
                    value={editingRequest.className}
                    onChange={(e) => setEditingRequest({ ...editingRequest, className: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded bg-white font-medium"
                  >
                    <option value="">{isFr ? 'Sélectionner la classe' : 'اختر القسم...'}</option>
                    {availableClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                    {editingRequest.className && !availableClasses.includes(editingRequest.className) && (
                      <option value={editingRequest.className}>{editingRequest.className}</option>
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">{isFr ? "Établissement d'origine" : 'المؤسسة الأصلية'}</label>
                <input
                  type="text"
                  required
                  value={editingRequest.originSchool}
                  onChange={(e) => setEditingRequest({ ...editingRequest, originSchool: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Direction' : 'المديرية الأصلية'}</label>
                  <input
                    type="text"
                    value={editingRequest.originDirectorate}
                    onChange={(e) => setEditingRequest({ ...editingRequest, originDirectorate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Date' : 'تاريخ الطلب'}</label>
                  <input
                    type="date"
                    value={editingRequest.requestDate}
                    onChange={(e) => setEditingRequest({ ...editingRequest, requestDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingRequest(null)}
                  className="px-3 py-1.5 border rounded hover:bg-slate-50 cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded cursor-pointer"
                >
                  {isFr ? 'Enregistrer' : 'حفظ التعديل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ModuleModal>
  );
};

/* 6. إرسال ملفات مدرسية */
export const FileTransfersModule: React.FC<{
  transfers: FileTransfer[];
  students?: Student[];
  initialStudent?: Student | null;
  schoolInfo: SchoolInfo;
  onAddTransfer: (t: FileTransfer) => void;
  onEditTransfer?: (t: FileTransfer) => void;
  onUpdateStatus: (id: string, status: FileTransfer['status']) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}> = ({ transfers, students = [], initialStudent, schoolInfo, onAddTransfer, onEditTransfer, onUpdateStatus, onDelete, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const availableClasses = useMemo(() => {
    const fromStudents = Array.from(new Set(students.map((s) => s.className).filter(Boolean)));
    if (fromStudents.length > 0) return fromStudents.sort();
    return [
      'جذع مشترك علوم 1',
      'جذع مشترك علوم 2',
      'جذع مشترك آداب 1',
      '1 باك علوم تجريبية 1',
      '1 باك آداب 1',
      '2 باك علوم فيزيائية 1',
      '2 باك علوم الحياة والأرض 1',
      '2 باك آداب 1',
    ];
  }, [students]);

  const departingStudents = useMemo(() => {
    return students.filter((s) => s.status === 'مغادر');
  }, [students]);

  const [studentName, setStudentName] = useState(
    initialStudent ? `${initialStudent.lastName} ${initialStudent.firstName}`.trim() : ''
  );
  const [massarCode, setMassarCode] = useState(initialStudent?.massarCode ?? '');
  const [className, setClassName] = useState(initialStudent?.className ?? '');
  const [destinationSchool, setDestinationSchool] = useState(
    initialStudent?.destinationSchool || initialStudent?.originSchool || ''
  );
  const [destinationDirectorate, setDestinationDirectorate] = useState('');
  const [editingTransfer, setEditingTransfer] = useState<FileTransfer | null>(null);
  const [selectedPrintTransfer, setSelectedPrintTransfer] = useState<FileTransfer | null>(null);

  React.useEffect(() => {
    if (initialStudent) {
      setStudentName(`${initialStudent.lastName} ${initialStudent.firstName}`.trim());
      setMassarCode(initialStudent.massarCode || '');
      if (initialStudent.className) setClassName(initialStudent.className);
      if (initialStudent.destinationSchool || initialStudent.originSchool) {
        setDestinationSchool(initialStudent.destinationSchool || initialStudent.originSchool || '');
      }
    }
  }, [initialStudent]);

  React.useEffect(() => {
    if (!className && availableClasses.length > 0) {
      setClassName(availableClasses[0]);
    }
  }, [availableClasses, className]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim() || !destinationSchool.trim()) return;
    onAddTransfer({
      id: `TRN-${Date.now()}`,
      studentName: studentName.trim(),
      massarCode: massarCode.trim() || 'D135000000',
      className,
      destinationSchool: destinationSchool.trim(),
      destinationDirectorate: destinationDirectorate.trim(),
      sendDate: new Date().toISOString().slice(0, 10),
      dispatchNumber: `${transfers.length + 90}/2026`,
      status: 'مرسل',
    });
    setStudentName('');
    setMassarCode('');
    setDestinationSchool('');
  };

  return (
    <ModuleModal
      title={t('fileTransfers')}
      subtitle={
        language === 'fr'
          ? `Registre des envois de dossiers scolaires des élèves sortants — ${schoolInfo.institution}`
          : `سجل إرساليات الملفات المدرسية للمغادرين — ${schoolInfo.institution}`
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {departingStudents.length > 0 ? (
          <div className="no-print bg-amber-50 border border-amber-200 p-2.5 rounded flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-amber-900">
              {isFr ? 'Sélectionner un élève partant:' : '⚡ اختر تلميذاً مغادراً لتعبئة بياناته تلقائياً:'}
            </span>
            <select
              value=""
              onChange={(e) => {
                const stu = departingStudents.find((s) => s.id === e.target.value);
                if (stu) {
                  setStudentName(`${stu.lastName} ${stu.firstName}`.trim());
                  setMassarCode(stu.massarCode || '');
                  if (stu.className) setClassName(stu.className);
                  if (stu.destinationSchool || stu.originSchool) {
                    setDestinationSchool(stu.destinationSchool || stu.originSchool || '');
                  }
                }
              }}
              className="px-2.5 py-1 text-xs border border-amber-300 rounded bg-white font-semibold text-slate-800"
            >
              <option value="">{isFr ? '-- Choisir un élève partant --' : '-- اختر تلميذاً من لائحة المغادرين --'}</option>
              {departingStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.lastName} {s.firstName} ({s.className}) {s.destinationSchool ? `[المؤسسة المستقبلة: ${s.destinationSchool}]` : ''}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="no-print bg-slate-50 border border-slate-200 p-2.5 rounded text-xs text-slate-600">
            {isFr
              ? 'Aucun élève avec le statut «Partant» dans la liste des élèves.'
              : '📌 ملاحظة: لا يوجد تلاميذ مسجلين بحالة «مغادر» في لائحة التلاميذ حالياً. تقتصر هذه القائمة على التلاميذ المغادرين فقط، أو يمكنك كتابة البيانات يدوياً أدناه.'}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white p-3.5 border border-slate-300 rounded"
        >
          <input
            type="text"
            required
            value={studentName}
            onChange={(e) => setStudentName(e.target.value)}
            placeholder="الاسم الكامل للتلميذ"
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <input
            type="text"
            value={massarCode}
            onChange={(e) => setMassarCode(e.target.value)}
            placeholder="رقم مسار"
            className="px-3 py-2 text-sm border border-slate-300 rounded font-mono"
          />
          <input
            type="text"
            required
            value={destinationSchool}
            onChange={(e) => setDestinationSchool(e.target.value)}
            placeholder={isFr ? "Établissement d'accueil" : 'المؤسسة المستقبلة'}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? "Enregistrer l'envoi" : 'تسجيل إرسال'}</span>
          </button>
          <select
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            className="sm:col-span-3 px-3 py-2 text-xs border border-slate-300 rounded bg-white font-semibold"
          >
            <option value="">{isFr ? 'Sélectionner la classe' : 'اختر القسم...'}</option>
            {availableClasses.map((cls) => (
              <option key={cls} value={cls}>
                {cls}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={destinationDirectorate}
            onChange={(e) => setDestinationDirectorate(e.target.value)}
            placeholder={isFr ? "Direction provinciale d'accueil" : 'المديرية المستقبلة'}
            className="sm:col-span-3 px-3 py-1.5 text-xs border border-slate-300 rounded"
          />
        </form>

        {transfers.length > 0 && (
          <div className="no-print flex items-center justify-between bg-amber-50 border border-amber-200 p-2 rounded">
            <span className="text-xs font-bold text-amber-900">
              {isFr
                ? "Imprimer le modèle officiel d'envoi de dossier (deux volets sur A4 paysage) :"
                : '📄 النموذج الإداري المغربي الرسمي لإرساليات الملفات المدرسية (نسختان متطابقتان جنباً إلى جنب في ورقة A4 بالعرض) :'}
            </span>
            <button
              type="button"
              onClick={() => setSelectedPrintTransfer(transfers[0])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded text-xs font-bold shadow cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Aperçu du modèle officiel' : 'معاينة النموذج الرسمي للطباعة'}</span>
            </button>
          </div>
        )}

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-100 border-b">
              <tr>
                <th className="p-2.5">{isFr ? 'N° Envoi' : 'رقم الإرسالية'}</th>
                <th className="p-2.5">{isFr ? 'Élève' : 'التلميذ(ة)'}</th>
                <th className="p-2.5">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                <th className="p-2.5">{isFr ? "Établissement d'accueil" : 'المؤسسة المستقبلة'}</th>
                <th className="p-2.5">{isFr ? "Date d'envoi" : 'تاريخ الإرسال'}</th>
                <th className="p-2.5">{isFr ? 'Statut' : 'الوضعية'}</th>
                <th className="p-2.5 no-print">{isFr ? 'Actions' : 'إجراءات'}</th>
              </tr>
            </thead>
            <tbody>
              {transfers.map((t) => (
                <tr key={t.id} className="border-b hover:bg-slate-50">
                  <td className="p-2.5 font-bold tabular-nums">{t.dispatchNumber}</td>
                  <td className="p-2.5 font-bold">
                    {t.studentName}
                    <span className="block text-[11px] text-slate-500">{t.className}</span>
                  </td>
                  <td className="p-2.5 font-mono tabular-nums">{t.massarCode}</td>
                  <td className="p-2.5">
                    {t.destinationSchool} ({t.destinationDirectorate})
                  </td>
                  <td className="p-2.5 tabular-nums">{t.sendDate}</td>
                  <td className="p-2.5">
                    <select
                      value={t.status}
                      onChange={(e) => onUpdateStatus(t.id, e.target.value as FileTransfer['status'])}
                      className="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-semibold"
                    >
                      <option value="مرسل">{isFr ? 'Envoyé' : 'مرسل'}</option>
                      <option value="تم الاستلام">{isFr ? 'Reçu' : 'تم الاستلام'}</option>
                    </select>
                  </td>
                  <td className="p-2.5 no-print">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedPrintTransfer(t)}
                        className="p-1.5 bg-amber-100 text-amber-900 rounded border border-amber-300 hover:bg-amber-200 cursor-pointer"
                        title={isFr ? 'Aperçu pour impression' : 'معاينة المراسلة للطباعة'}
                      >
                        <Printer className="w-3.5 h-3.5" />
                      </button>
                      {onEditTransfer && (
                        <button
                          type="button"
                          onClick={() => setEditingTransfer(t)}
                          className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                          title={isFr ? 'Modifier' : 'تعديل'}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDelete(t.id)}
                        className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                        title={isFr ? 'Supprimer' : 'حذف'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedPrintTransfer && (
        <DualSlipPrintModal
          type="transfer"
          primaryRecord={selectedPrintTransfer}
          allRecords={transfers}
          students={students}
          schoolInfo={schoolInfo}
          onClose={() => setSelectedPrintTransfer(null)}
        />
      )}

      {/* Edit Transfer Modal */}
      {editingTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-md w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="font-bold text-sm text-slate-800">
                {isFr ? "Modifier l'envoi de dossier" : 'تعديل إرسالية الملف المدرسي'}
              </h3>
              <button type="button" onClick={() => setEditingTransfer(null)} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditTransfer?.(editingTransfer);
                setEditingTransfer(null);
              }}
              className="space-y-2.5 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">{isFr ? 'Élève' : 'اسم التلميذ(ة)'}</label>
                <input
                  type="text"
                  required
                  value={editingTransfer.studentName}
                  onChange={(e) => setEditingTransfer({ ...editingTransfer, studentName: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Code Massar' : 'رقم مسار'}</label>
                  <input
                    type="text"
                    value={editingTransfer.massarCode}
                    onChange={(e) => setEditingTransfer({ ...editingTransfer, massarCode: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Classe' : 'القسم'}</label>
                  <select
                    value={editingTransfer.className}
                    onChange={(e) => setEditingTransfer({ ...editingTransfer, className: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded bg-white font-medium"
                  >
                    <option value="">{isFr ? 'Sélectionner la classe' : 'اختر القسم...'}</option>
                    {availableClasses.map((cls) => (
                      <option key={cls} value={cls}>
                        {cls}
                      </option>
                    ))}
                    {editingTransfer.className && !availableClasses.includes(editingTransfer.className) && (
                      <option value={editingTransfer.className}>{editingTransfer.className}</option>
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">{isFr ? "Établissement d'accueil" : 'المؤسسة المستقبلة'}</label>
                <input
                  type="text"
                  required
                  value={editingTransfer.destinationSchool}
                  onChange={(e) => setEditingTransfer({ ...editingTransfer, destinationSchool: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Direction' : 'المديرية المستقبلة'}</label>
                  <input
                    type="text"
                    value={editingTransfer.destinationDirectorate}
                    onChange={(e) => setEditingTransfer({ ...editingTransfer, destinationDirectorate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isFr ? "Date d'envoi" : 'تاريخ الإرسال'}</label>
                  <input
                    type="date"
                    value={editingTransfer.sendDate}
                    onChange={(e) => setEditingTransfer({ ...editingTransfer, sendDate: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingTransfer(null)}
                  className="px-3 py-1.5 border rounded hover:bg-slate-50 cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded cursor-pointer"
                >
                  {isFr ? 'Enregistrer' : 'حفظ التعديل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ModuleModal>
  );
};

/* 13. ورقة السماح بالدخول */
export const EntryPermissionModule: React.FC<{
  students: Student[];
  permissions: EntryPermission[];
  schoolInfo: SchoolInfo;
  initialStudent?: Student | null;
  onAddPermission: (item: EntryPermission) => void;
  onEditPermission?: (item: EntryPermission) => void;
  onDeletePermission?: (id: string) => void;
  onClose: () => void;
}> = ({
  students,
  permissions,
  schoolInfo,
  initialStudent,
  onAddPermission,
  onEditPermission,
  onDeletePermission,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(
    initialStudent?.className ?? classes[0] ?? ''
  );
  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );
  const [selectedStudentId, setSelectedStudentId] = useState(
    initialStudent?.id ?? classStudents[0]?.id ?? ''
  );
  const [reason, setReason] = useState('تأخر طارئ مبرر');
  const [guardianPresent, setGuardianPresent] = useState(false);
  const [note, setNote] = useState('');
  const [activeSlip, setActiveSlip] = useState<EntryPermission | null>(permissions[0] ?? null);
  const [editingPermission, setEditingPermission] = useState<EntryPermission | null>(null);

  const currentStudent =
    classStudents.find((s) => s.id === selectedStudentId) ?? classStudents[0];

  const handleIssue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentStudent) return;
    const now = new Date();
    const item: EntryPermission = {
      id: `ENT-${Date.now()}`,
      studentId: currentStudent.id,
      studentName: `${currentStudent.lastName} ${currentStudent.firstName}`,
      massarCode: currentStudent.massarCode,
      className: currentStudent.className,
      date: now.toISOString().slice(0, 10),
      time: now.toTimeString().slice(0, 5),
      reason,
      guardianPresent,
      note: note.trim() || 'يسمح له بمتابعة الحصة الدراسية',
    };
    onAddPermission(item);
    setActiveSlip(item);
    setNote('');
  };

  return (
    <ModuleModal
      title={t('entryPermission')}
      subtitle={
        language === 'fr'
          ? "Émission des billets d'autorisation d'entrée en classe pour les élèves en retard ou absents"
          : 'إصدار تذاكر السماح بالدخول إلى القسم للتلاميذ المتغيبين أو المتأخرين'
      }
      onClose={onClose}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Form + History */}
        <div className="no-print space-y-4">
          <form onSubmit={handleIssue} className="bg-white border border-slate-300 rounded p-4 space-y-3">
            <h3 className="font-bold text-sm border-b pb-2">{isFr ? "Nouveau billet d'entrée" : 'إصدار إذن جديد بالدخول'}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="text-xs font-semibold">
                {isFr ? 'Classe' : 'القسم'}
                <select
                  value={selectedClass}
                  onChange={(e) => {
                    const nextClass = e.target.value;
                    setSelectedClass(nextClass);
                    const first = students.find((s) => s.className === nextClass);
                    if (first) setSelectedStudentId(first.id);
                  }}
                  className="mt-1 w-full px-2.5 py-2 text-sm border border-slate-300 rounded bg-white"
                >
                  {classes.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold">
                {isFr ? 'Élève' : 'التلميذ(ة)'}
                <select
                  value={currentStudent?.id ?? ''}
                  onChange={(e) => setSelectedStudentId(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-sm border border-slate-300 rounded bg-white"
                >
                  {classStudents.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.lastName} {s.firstName}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block text-xs font-semibold">
              {isFr ? 'Motif du retard / absence' : 'سبب الغياب / التأخر'}
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 text-sm border border-slate-300 rounded bg-white"
              >
                <option value="تأخر طارئ مبرر">{isFr ? 'Retard fortuit justifié' : 'تأخر طارئ مبرر'}</option>
                <option value="حضور ولي الأمر وتبرير الغياب">{isFr ? 'Présence du tuteur et justification' : 'حضور ولي الأمر وتبرير الغياب'}</option>
                <option value="شهادة طبية">{isFr ? 'Certificat médical' : 'شهادة طبية'}</option>
                <option value="التزام كتابي بعدم التكرار">{isFr ? 'Engagement écrit' : 'التزام كتابي بعدم التكرار'}</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={guardianPresent}
                onChange={(e) => setGuardianPresent(e.target.checked)}
              />
              <span>{isFr ? 'En présence du tuteur' : 'بحضور ولي الأمر'}</span>
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isFr ? 'Observation du Surveillant Général (optionnel)...' : 'ملاحظة الحارس العام (اختياري)...'}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded"
            />
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isFr ? 'Enregistrer et préparer le billet' : 'تسجيل وإعداد الورقة للطباعة'}</span>
            </button>
          </form>

          <div className="bg-white border border-slate-300 rounded p-3 max-h-60 overflow-y-auto">
            <h4 className="text-xs font-bold text-slate-600 mb-2">{isFr ? `Derniers billets émis (${permissions.length})` : `آخر التذاكر المصدرة (${permissions.length})`}</h4>
            <div className="space-y-1.5">
              {permissions.map((p) => (
                <div
                  key={p.id}
                  className={`w-full flex items-center justify-between p-2 rounded border text-xs ${
                    activeSlip?.id === p.id
                      ? 'bg-amber-50 border-amber-400'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSlip(p)}
                    className="flex-1 text-right cursor-pointer"
                  >
                    <div className="font-bold">
                      {p.studentName} — <span className="text-blue-800">{p.className}</span>
                    </div>
                    <div className="text-slate-500 tabular-nums">
                      {p.date} ({p.time}) · {p.reason}
                    </div>
                  </button>
                  <div className="flex items-center gap-1 shrink-0 mr-1.5">
                    {onEditPermission && (
                      <button
                        type="button"
                        onClick={() => setEditingPermission(p)}
                        className="p-1 text-blue-700 hover:bg-blue-100 rounded border border-blue-200 cursor-pointer"
                        title={isFr ? 'Modifier' : 'تعديل'}
                      >
                        <Edit className="w-3 h-3" />
                      </button>
                    )}
                    {onDeletePermission && (
                      <button
                        type="button"
                        onClick={() => {
                          onDeletePermission(p.id);
                          if (activeSlip?.id === p.id) setActiveSlip(null);
                        }}
                        className="p-1 text-red-600 hover:bg-red-100 rounded border border-red-200 cursor-pointer"
                        title={isFr ? 'Supprimer' : 'حذف'}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Printable Official Slip */}
        <div className="bg-white border-2 border-slate-800 rounded p-6 flex flex-col justify-between min-h-[340px]">
          {activeSlip ? (
            <div className="space-y-4">
              <div className="flex justify-between text-xs font-bold border-b-2 border-slate-800 pb-3">
                <div>
                  <div>{schoolInfo.academy}</div>
                  <div>{schoolInfo.directorate}</div>
                  <div>{schoolInfo.institution}</div>
                </div>
                <div className="text-left">
                  <div>{isFr ? 'Surveillance Générale' : 'الحراسة العامة للخارجية'}</div>
                  <div>{isFr ? 'Année: ' : 'الموسم: '}{schoolInfo.academicYear}</div>
                </div>
              </div>

              <div className="text-center py-2 bg-slate-100 border border-slate-400 rounded font-extrabold text-lg">
                {isFr ? "BILLET D'AUTORISATION D'ENTRÉE" : 'ورقة السماح بالدخول إلى القسم'}
              </div>

              <div className="space-y-2.5 text-sm leading-7">
                <div>
                  {isFr ? "L'élève : " : 'يُسمح للتلميذ(ة): '}<strong>{activeSlip.studentName}</strong>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    {isFr ? 'Classe : ' : 'القسم: '}<strong>{activeSlip.className}</strong>
                  </div>
                  <div>
                    {isFr ? 'Code Massar : ' : 'رقم مسار: '}<strong className="font-mono">{activeSlip.massarCode}</strong>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    {isFr ? 'Date : ' : 'التاريخ: '}<strong className="tabular-nums">{activeSlip.date}</strong>
                  </div>
                  <div>
                    {isFr ? 'Heure : ' : 'الساعة: '}<strong className="tabular-nums">{activeSlip.time}</strong>
                  </div>
                </div>
                <div>
                  {isFr ? 'Motif : ' : 'المبرر: '}<strong>{activeSlip.reason}</strong>{' '}
                  {activeSlip.guardianPresent ? (isFr ? '(En présence du tuteur)' : '(بحضور ولي الأمر)') : ''}
                </div>
                <div>
                  {isFr ? 'Observation : ' : 'ملاحظة: '}<span className="text-slate-700">{activeSlip.note}</span>
                </div>
              </div>

              <div className="pt-6 flex justify-between text-xs font-bold border-t border-slate-300">
                <span>{isFr ? 'Signature du Surveillant Général' : 'توقيع الحارس العام للخارجية'}</span>
                <span>{isFr ? 'Vu du Professeur' : 'اطلاع الأستاذ(ة)'}</span>
              </div>
            </div>
          ) : (
            <div className="text-center text-slate-500 my-auto">{isFr ? 'Sélectionnez un billet ou émettez-en un nouveau.' : 'اختر تذكرة أو أصدر تذكرة جديدة.'}</div>
          )}
        </div>
      </div>

      {/* Edit Entry Permission Modal */}
      {editingPermission && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg p-5 max-w-md w-full border border-slate-300 shadow-xl space-y-3">
            <div className="flex items-center justify-between pb-2 border-b">
              <h3 className="font-bold text-sm text-slate-800">
                {isFr ? 'Modifier le billet d’entrée' : 'تعديل ورقة السماح بالدخول'}
              </h3>
              <button type="button" onClick={() => setEditingPermission(null)} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditPermission?.(editingPermission);
                if (activeSlip?.id === editingPermission.id) {
                  setActiveSlip(editingPermission);
                }
                setEditingPermission(null);
              }}
              className="space-y-2.5 text-xs"
            >
              <div>
                <label className="block font-semibold mb-1">{isFr ? 'Élève' : 'اسم التلميذ'}</label>
                <input
                  type="text"
                  disabled
                  value={`${editingPermission.studentName} (${editingPermission.className})`}
                  className="w-full px-2.5 py-1.5 border rounded bg-slate-100 text-slate-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Date' : 'التاريخ'}</label>
                  <input
                    type="date"
                    value={editingPermission.date}
                    onChange={(e) => setEditingPermission({ ...editingPermission, date: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">{isFr ? 'Heure' : 'الساعة'}</label>
                  <input
                    type="time"
                    value={editingPermission.time}
                    onChange={(e) => setEditingPermission({ ...editingPermission, time: e.target.value })}
                    className="w-full px-2.5 py-1.5 border rounded"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">{isFr ? 'Motif' : 'سبب التأخر أو الغياب'}</label>
                <input
                  type="text"
                  required
                  value={editingPermission.reason}
                  onChange={(e) => setEditingPermission({ ...editingPermission, reason: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded"
                />
              </div>
              <div>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingPermission.guardianPresent}
                    onChange={(e) => setEditingPermission({ ...editingPermission, guardianPresent: e.target.checked })}
                  />
                  <span>{isFr ? 'En présence du tuteur' : 'بحضور ولي الأمر'}</span>
                </label>
              </div>
              <div>
                <label className="block font-semibold mb-1">{isFr ? 'Observation' : 'ملاحظة الحارس العام'}</label>
                <input
                  type="text"
                  value={editingPermission.note}
                  onChange={(e) => setEditingPermission({ ...editingPermission, note: e.target.value })}
                  className="w-full px-2.5 py-1.5 border rounded"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t">
                <button
                  type="button"
                  onClick={() => setEditingPermission(null)}
                  className="px-3 py-1.5 border rounded hover:bg-slate-50 cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-bold rounded cursor-pointer"
                >
                  {isFr ? 'Enregistrer' : 'حفظ التعديل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ModuleModal>
  );
};
