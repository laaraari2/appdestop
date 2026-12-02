import React, { useMemo, useRef, useState } from 'react';
import { Calendar, Plus, Trash2, Printer, CheckCircle2, FileSpreadsheet, RotateCcw, Edit, X, RefreshCw, Download, Upload, Search, Filter, Lock, ShieldCheck, AlertTriangle, Phone } from 'lucide-react';
import type { CalendarEvent, HomeworkTrackingItem, MonthlyAbsenceStore, SchoolInfo, StaffMember, Student } from '../../types/school';
import { exportRowsToExcel, exportHomeworkTrackingExcel, parseHomeworkTrackingExcel } from '../../utils/excelUtils';
import { exportProtectedAbsenceSheetExcel, parseProtectedAbsenceSheetExcel } from '../../utils/protectedAbsenceExcel';
import { printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

/* 10. اليومية السنوية */
export const AnnualCalendarModule: React.FC<{
  events: CalendarEvent[];
  schoolInfo: SchoolInfo;
  onAddEvent: (ev: CalendarEvent) => void;
  onEditEvent?: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onResetOfficialCalendar: () => void;
  onClose: () => void;
}> = ({ events, schoolInfo, onAddEvent, onEditEvent, onDeleteEvent, onResetOfficialCalendar, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('2026-11-25');
  const [endDate, setEndDate] = useState('2026-11-25');
  const [category, setCategory] = useState<CalendarEvent['category']>('إداري');
  const [notes, setNotes] = useState('');
  const [filterCategory, setFilterCategory] = useState<'الكل' | CalendarEvent['category']>('الكل');
  const [searchTerm, setSearchTerm] = useState('');
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  const sortedEvents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return [...events]
      .filter((ev) => (filterCategory === 'الكل' ? true : ev.category === filterCategory))
      .filter((ev) =>
        !q
          ? true
          : ev.title.toLowerCase().includes(q) || ev.notes.toLowerCase().includes(q)
      )
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [events, filterCategory, searchTerm]);

  const counts = useMemo(
    () => ({
      total: events.length,
      holidays: events.filter((e) => e.category === 'عطلة').length,
      assessments: events.filter((e) => e.category === 'فروض').length,
      exams: events.filter((e) => e.category === 'امتحان').length,
      admin: events.filter((e) => e.category === 'إداري').length,
    }),
    [events]
  );

  const upcomingEvent = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return [...events]
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .find((ev) => (ev.endDate || ev.startDate) >= todayIso);
  }, [events]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddEvent({
      id: `CAL-${Date.now()}`,
      title: title.trim(),
      startDate,
      endDate: endDate || startDate,
      category,
      notes: notes.trim(),
    });
    setTitle('');
    setNotes('');
  };

  return (
    <ModuleModal
      title={
        language === 'fr'
          ? `${t('annualCalendar')} — Année Scolaire ${schoolInfo.academicYear}`
          : `اليومية السنوية — التنظيم التربوي ${schoolInfo.academicYear}`
      }
      subtitle={
        language === 'fr'
          ? `Calendrier ministériel officiel — ${schoolInfo.institution}`
          : `المقرر الوزاري بشأن تنظيم السنة الدراسية ${schoolInfo.academicYear} — ${schoolInfo.institution}`
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="bg-white border border-slate-300 p-2.5 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Total jalons' : 'مجموع المحطات'}</div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums">{counts.total}</div>
          </div>
          <div className="bg-white border border-slate-300 p-2.5 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Vacances scolaires' : 'العطل المدرسية والدينية'}</div>
            <div className="text-xl font-extrabold text-emerald-700 tabular-nums">{counts.holidays}</div>
          </div>
          <div className="bg-white border border-slate-300 p-2.5 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Contrôles continus' : 'فترات المراقبة المستمرة'}</div>
            <div className="text-xl font-extrabold text-amber-700 tabular-nums">{counts.assessments}</div>
          </div>
          <div className="bg-white border border-slate-300 p-2.5 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Examens certifiants' : 'الامتحانات الإشهادية'}</div>
            <div className="text-xl font-extrabold text-red-700 tabular-nums">{counts.exams}</div>
          </div>
          <div className="bg-white border border-slate-300 p-2.5 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Jalons administratifs' : 'محطات إدارية ومجالس'}</div>
            <div className="text-xl font-extrabold text-blue-800 tabular-nums">{counts.admin}</div>
          </div>
        </div>

        {/* Next Upcoming Milestone Highlight */}
        {upcomingEvent && (
          <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-400 rounded px-3.5 py-2.5 text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-amber-800 shrink-0" />
              <span className="font-extrabold text-amber-950">{isFr ? 'Prochain jalon :' : 'المحطة القادمة الأقرب:'}</span>
              <span className="font-bold text-slate-900">{upcomingEvent.title}</span>
              <span className="text-xs font-bold text-amber-900">({upcomingEvent.category})</span>
            </div>
            <div className="font-bold text-slate-800 tabular-nums">
              {upcomingEvent.startDate === upcomingEvent.endDate
                ? upcomingEvent.startDate
                : `من ${upcomingEvent.startDate} إلى ${upcomingEvent.endDate}`}
            </div>
          </div>
        )}

        {/* Add Event Form */}
        <form
          onSubmit={handleSubmit}
          className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white p-3.5 border border-slate-300 rounded"
        >
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isFr ? 'Ajouter un jalon ou activité...' : 'إضافة محطة أو نشاط خاص بالمؤسسة...'}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CalendarEvent['category'])}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white"
          >
            <option value="عطلة">{isFr ? 'Vacances' : 'عطلة'}</option>
            <option value="فروض">{isFr ? 'Contrôles' : 'فروض'}</option>
            <option value="امتحان">{isFr ? 'Examen' : 'امتحان'}</option>
            <option value="إداري">{isFr ? 'Administratif' : 'إداري'}</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? 'Ajouter' : 'إضافة'}</span>
          </button>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={isFr ? 'Notes et détails (optionnel)...' : 'ملاحظات وتفاصيل إضافية (اختياري)...'}
            className="sm:col-span-6 px-3 py-1.5 text-xs border border-slate-300 rounded"
          />
        </form>

        {/* Filters & Actions Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-white p-3 border border-slate-300 rounded">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['الكل', 'عطلة', 'فروض', 'امتحان', 'إداري'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {isFr ? (cat === 'الكل' ? 'Tous' : cat === 'عطلة' ? 'Vacances' : cat === 'فروض' ? 'Contrôles' : cat === 'امتحان' ? 'Examens' : 'Admin') : cat}
              </button>
            ))}
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={isFr ? 'Recherche dans le calendrier...' : 'بحث في اليومية...'}
              className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetOfficialCalendar}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isFr ? "Rétablir l'arrêté ministériel" : 'استعادة المقرر الوزاري 2026/2027'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  sortedEvents.map((ev, idx) => ({
                    'ر.ت': idx + 1,
                    'التصنيف': ev.category,
                    'المحطة / الحدث': ev.title,
                    'تاريخ البداية': ev.startDate,
                    'تاريخ النهاية': ev.endDate,
                    'ملاحظات': ev.notes,
                  })),
                  'اليومية_السنوية_2027',
                  'اليومية_السنوية_التنظيم_التربوي_2026_2027.xlsx'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-100 border-b border-slate-300">
              <tr>
                <th className="p-2.5 w-12">{isFr ? 'N°' : 'ر.ت'}</th>
                <th className="p-2.5 w-20">{isFr ? 'Catégorie' : 'التصنيف'}</th>
                <th className="p-2.5">{isFr ? 'Événement / Jalon' : 'الحدث / المحطة'}</th>
                <th className="p-2.5 w-28">{isFr ? 'Du' : 'من'}</th>
                <th className="p-2.5 w-28">{isFr ? 'Au' : 'إلى'}</th>
                <th className="p-2.5">{isFr ? 'Notes' : 'ملاحظات'}</th>
                <th className="p-2.5 no-print w-20">{isFr ? 'Actions' : 'إجراءات'}</th>
              </tr>
            </thead>
            <tbody>
              {sortedEvents.map((ev, idx) => (
                <tr key={ev.id} className="border-b border-slate-200 hover:bg-slate-50">
                  <td className="p-2.5 tabular-nums text-slate-500">{idx + 1}</td>
                  <td className="p-2.5 font-bold">
                    <span
                      className={
                        ev.category === 'عطلة'
                          ? 'text-emerald-700'
                          : ev.category === 'امتحان'
                          ? 'text-red-700'
                          : ev.category === 'فروض'
                          ? 'text-amber-700'
                          : 'text-blue-800'
                      }
                    >
                      {ev.category}
                    </span>
                  </td>
                  <td className="p-2.5 font-bold">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{ev.title}</span>
                    </div>
                  </td>
                  <td className="p-2.5 tabular-nums">{ev.startDate}</td>
                  <td className="p-2.5 tabular-nums">{ev.endDate}</td>
                  <td className="p-2.5 text-slate-600">{ev.notes}</td>
                  <td className="p-2.5 no-print">
                    <div className="flex items-center gap-1.5">
                      {onEditEvent && (
                        <button
                          type="button"
                          onClick={() => setEditingEvent(ev)}
                          className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                          title={isFr ? 'Modifier' : 'تعديل'}
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(isFr ? 'Voulez-vous vraiment supprimer cet événement ?' : 'هل أنت متأكد من حذف هذه المحطة؟')) {
                            onDeleteEvent(ev.id);
                          }
                        }}
                        className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                        title={isFr ? 'Supprimer' : 'حذف'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sortedEvents.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-slate-500">
                    {isFr ? 'Aucun événement correspondant.' : 'لا توجد محطات مطابقة للتصفية المختارة.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {editingEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-base text-slate-900">
                  {isFr ? "Modifier l'événement / le jalon" : 'تعديل المحطة / الحدث'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Événement / Jalon' : 'الحدث / المحطة'}</label>
                  <input
                    type="text"
                    value={editingEvent.title}
                    onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded text-sm font-semibold"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Date de début' : 'تاريخ البداية'}</label>
                    <input
                      type="date"
                      value={editingEvent.startDate}
                      onChange={(e) => setEditingEvent({ ...editingEvent, startDate: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Date de fin' : 'تاريخ النهاية'}</label>
                    <input
                      type="date"
                      value={editingEvent.endDate}
                      onChange={(e) => setEditingEvent({ ...editingEvent, endDate: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded tabular-nums"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Catégorie' : 'التصنيف'}</label>
                  <select
                    value={editingEvent.category}
                    onChange={(e) => setEditingEvent({ ...editingEvent, category: e.target.value as CalendarEvent['category'] })}
                    className="w-full px-3 py-2 border border-slate-300 rounded bg-white font-semibold"
                  >
                    <option value="عطلة">{isFr ? 'Vacances' : 'عطلة'}</option>
                    <option value="فروض">{isFr ? 'Contrôles' : 'فروض'}</option>
                    <option value="امتحان">{isFr ? 'Examen' : 'امتحان'}</option>
                    <option value="إداري">{isFr ? 'Administratif' : 'إداري'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Notes / Remarques' : 'ملاحظات وتفاصيل'}</label>
                  <input
                    type="text"
                    value={editingEvent.notes}
                    onChange={(e) => setEditingEvent({ ...editingEvent, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingEvent(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onEditEvent && editingEvent.title.trim()) {
                      onEditEvent(editingEvent);
                      setEditingEvent(null);
                    }
                  }}
                  className="px-4 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  {isFr ? 'Enregistrer les modifications' : 'حفظ التعديلات'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};

/* 11 & 12. ورقة الغياب الأسبوعية / ورقة غياب نصف الأسبوعية */
const DAYS_AR = ['الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAYS_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const MONTH_NAMES_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو',
  'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'
];

interface SheetDay {
  index: number;
  name: string;
  dateStr: string;
  dayPadded: string;
  monthKey: string;
  displayDate: string;
}

export const AbsenceSheetModule: React.FC<{
  mode: 'weekly' | 'midweek';
  students: Student[];
  schoolInfo: SchoolInfo;
  monthlyAbsenceStore?: MonthlyAbsenceStore;
  onSyncAbsenceToMonthly?: (
    monthKey: string,
    studentId: string,
    dayPadded: string,
    period: 'AM' | 'PM',
    markOrBool: boolean | 'u' | 'j' | 'l' | ''
  ) => void;
  onOpenParentContact?: (
    studentId?: string,
    className?: string,
    dateStr?: string,
    period?: 'AM' | 'PM' | 'FULL_DAY'
  ) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}> = ({ mode, students, schoolInfo, monthlyAbsenceStore, onSyncAbsenceToMonthly, onOpenParentContact, onNotify, onClose }) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const classes = useMemo(() => Array.from(new Set(students.map((s) => s.className))), [students]);
  const [selectedClass, setSelectedClass] = useState(classes[0] ?? '');
  const protectedExcelInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Default to a Monday
  const getInitialMonday = () => {
    const today = new Date();
    const day = today.getDay();
    const diff = today.getDate() - day + (day === 0 ? -6 : 1);
    const mon = new Date(today);
    mon.setDate(diff);
    const y = mon.getFullYear();
    const m = String(mon.getMonth() + 1).padStart(2, '0');
    const d = String(mon.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const [weekStartDate, setWeekStartDate] = useState<string>(() => '2026-11-16');
  const [customWeekLabel, setCustomWeekLabel] = useState('');
  const [halfPeriod, setHalfPeriod] = useState<'first' | 'second'>('first');
  const [markedCells, setMarkedCells] = useState<Record<string, boolean>>({});

  const classStudents = useMemo(
    () => students.filter((s) => s.className === selectedClass),
    [students, selectedClass]
  );

  const activeDays: SheetDay[] = useMemo(() => {
    const [yStr, mStr, dStr] = weekStartDate.split('-');
    const base = new Date(Number(yStr) || 2026, (Number(mStr) || 11) - 1, Number(dStr) || 16);

    const dayIndices =
      mode === 'weekly'
        ? [0, 1, 2, 3, 4, 5]
        : halfPeriod === 'first'
        ? [0, 1, 2]
        : [3, 4, 5];

    return dayIndices.map((idx) => {
      const dt = new Date(base);
      dt.setDate(base.getDate() + idx);
      const y = dt.getFullYear();
      const m = String(dt.getMonth() + 1).padStart(2, '0');
      const d = String(dt.getDate()).padStart(2, '0');
      return {
        index: idx,
        name: isFr ? DAYS_FR[idx] : DAYS_AR[idx],
        dateStr: `${y}-${m}-${d}`,
        dayPadded: d,
        monthKey: `${y}-${m}`,
        displayDate: `${d}/${m}`,
      };
    });
  }, [weekStartDate, mode, halfPeriod, isFr]);

  const computedWeekLabel = useMemo(() => {
    if (activeDays.length === 0) return '';
    const first = activeDays[0];
    const last = activeDays[activeDays.length - 1];
    const monthNum = parseInt(first.dateStr.split('-')[1], 10) - 1;
    const monthName = isFr ? first.monthKey : (MONTH_NAMES_AR[monthNum] || '');
    const year = first.dateStr.split('-')[0];
    if (mode === 'weekly') {
      return isFr
        ? `Du ${first.dayPadded} au ${last.dayPadded} (${first.monthKey})`
        : `من ${first.dayPadded} إلى ${last.dayPadded} ${monthName} ${year}`;
    }
    const halfText = halfPeriod === 'first'
      ? (isFr ? '1ère moitié' : 'النصف الأول')
      : (isFr ? '2ème moitié' : 'النصف الثاني');
    return isFr
      ? `Du ${first.dayPadded} au ${last.dayPadded} (${halfText})`
      : `من ${first.dayPadded} إلى ${last.dayPadded} ${monthName} ${year} (${halfText})`;
  }, [activeDays, mode, halfPeriod, isFr]);

  const weekLabel = customWeekLabel || computedWeekLabel;

  const getCellMark = (studentId: string, day: SheetDay, period: 'ص' | 'م'): '' | 'u' | 'j' | 'l' => {
    const key = `${studentId}|${day.dateStr}|${period}`;
    if (markedCells[key] !== undefined) {
      return markedCells[key] ? 'u' : '';
    }
    const periodKey = period === 'ص' ? 'AM' : 'PM';
    const mark = monthlyAbsenceStore?.[day.monthKey]?.entries?.[studentId]?.dailyMarks?.[`${day.dayPadded}-${periodKey}`];
    if (mark === 'u' || mark === 'j' || mark === 'l') return mark;
    return '';
  };

  const isCellMarked = (studentId: string, day: SheetDay, period: 'ص' | 'م') => {
    const m = getCellMark(studentId, day, period);
    return m === 'u' || m === 'j' || m === 'l';
  };

  const toggleCell = (studentId: string, day: SheetDay, period: 'ص' | 'م') => {
    const key = `${studentId}|${day.dateStr}|${period}`;
    const curState = isCellMarked(studentId, day, period);
    const nextState = !curState;
    setMarkedCells((prev) => ({ ...prev, [key]: nextState }));

    const periodKey = period === 'ص' ? 'AM' : 'PM';
    if (onSyncAbsenceToMonthly) {
      onSyncAbsenceToMonthly(day.monthKey, studentId, day.dayPadded, periodKey, nextState);
    }
  };

  const handleExportProtectedExcel = async () => {
    if (classStudents.length === 0) {
      onNotify?.('لا يوجد تلاميذ في هذا القسم لتصدير السجل.', 'info');
      return;
    }
    try {
      setImportError(null);
      await exportProtectedAbsenceSheetExcel({
        className: selectedClass,
        weekLabel,
        days: activeDays,
        students: classStudents,
        schoolInfo,
        monthlyAbsenceStore,
        markedCells,
        isFr,
      });
      onNotify?.(
        `تم تصدير سجل الغياب المحمي لقسم ${selectedClass} (يسمح بإدخال الغياب فقط)`,
        'success'
      );
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'تعذر تصدير ملف Excel المحمي.',
        'info'
      );
    }
  };

  const handleImportProtectedExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);

    try {
      const result = await parseProtectedAbsenceSheetExcel(file, students, selectedClass);
      const nextMarked: Record<string, boolean> = { ...markedCells };

      for (const upd of result.updates) {
        const periodAr = upd.period === 'AM' ? 'ص' : 'م';
        const key = `${upd.studentId}|${upd.dateStr}|${periodAr}`;
        nextMarked[key] = upd.mark !== '';
        if (onSyncAbsenceToMonthly) {
          onSyncAbsenceToMonthly(upd.monthKey, upd.studentId, upd.dayPadded, upd.period, upd.mark);
        }
      }

      setMarkedCells(nextMarked);
      onNotify?.(
        `تم التحقق من سلامة الملف واستيراد الغياب لـ ${result.matchedStudentsCount} تلميذاً (${result.markedAbsencesCount} خانة غياب/تأخر).`,
        'success'
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذر قراءة الملف أو فشل التحقق من سلامته.';
      setImportError(msg);
      onNotify?.(msg, 'info');
    }
  };

  return (
    <ModuleModal
      title={mode === 'weekly' ? t('weeklyAbsence') : t('midweekAbsence')}
      subtitle={
        language === 'fr'
          ? "Feuille de présence et d'absence quotidienne matin / soir connectée au registre mensuel"
          : 'ورقة الحضور والغياب اليومية مرتبطة تلقائياً بالسجل الشهري والبطاقة الفردية'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-3 border border-slate-300 rounded shadow-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                {isFr ? 'Classe :' : 'القسم :'}
              </label>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white font-bold"
              >
                {classes.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                {isFr ? 'Date de début :' : 'تاريخ بداية الأسبوع :'}
              </label>
              <input
                type="date"
                value={weekStartDate}
                onChange={(e) => {
                  setWeekStartDate(e.target.value);
                  setCustomWeekLabel(''); // reset custom label to recalculate
                }}
                className="px-2.5 py-1 text-xs sm:text-sm border border-slate-300 rounded bg-white font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                {isFr ? 'Intitulé de la semaine :' : 'عنوان الأسبوع (للطباعة) :'}
              </label>
              <input
                type="text"
                value={weekLabel}
                onChange={(e) => setCustomWeekLabel(e.target.value)}
                placeholder="من ... إلى ..."
                className="px-2.5 py-1 text-xs sm:text-sm border border-slate-300 rounded min-w-[200px]"
              />
            </div>

            {mode === 'midweek' && (
              <div>
                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">
                  {isFr ? 'Période :' : 'الفترة :'}
                </label>
                <select
                  value={halfPeriod}
                  onChange={(e) => setHalfPeriod(e.target.value as 'first' | 'second')}
                  className="px-2.5 py-1 text-xs sm:text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  <option value="first">{isFr ? '1ère moitié (Lun - Mer)' : 'النصف الأول (الإثنين - الأربعاء)'}</option>
                  <option value="second">{isFr ? '2ème moitié (Jeu - Sam)' : 'النصف الثاني (الخميس - السبت)'}</option>
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={protectedExcelInputRef}
              type="file"
              accept=".xlsx"
              onChange={handleImportProtectedExcel}
              className="hidden"
            />
            <span className="hidden xl:inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-2.5 py-1 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>مربوط تلقائياً مع السجل الشهري</span>
            </span>

            <button
              type="button"
              onClick={handleExportProtectedExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shadow-xs transition"
              title="تصدير ملف Excel مقفول بكلمة سر يسمح بإدخال الغياب فقط دون أي تعديل"
            >
              <Lock className="w-3.5 h-3.5 text-amber-300" />
              <span>{isFr ? 'Exporter Excel Protégé' : 'تصدير سجل محمي (Excel)'}</span>
            </button>

            <button
              type="button"
              onClick={() => protectedExcelInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs transition"
              title="استيراد السجل المحمي بعد ملء الغياب والتحقق من عدم التلاعب بالملف"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>{isFr ? 'Importer Excel Protégé' : 'استيراد السجل المملوء'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenParentContact?.(undefined, selectedClass)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer shadow-xs transition"
              title={isFr ? 'Contacts avec les tuteurs' : 'سجل ومتابعة الاتصال بأولياء الأمور وتسجيل الاستجابة'}
            >
              <Phone className="w-4 h-4 text-emerald-100" />
              <span>{isFr ? 'Contacts Tuteurs' : 'اتصال بالأولياء وتوثيق الرد'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                printDocument({
                  title: `ورقة_الغياب_${selectedClass}`,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-500 text-slate-950 border border-slate-900 rounded cursor-pointer shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Imprimer la feuille' : 'طباعة الورقة'}</span>
            </button>
          </div>
        </div>

        {importError && (
          <div className="no-print flex items-center gap-2 p-2.5 bg-red-50 border border-red-400 rounded text-xs font-bold text-red-900">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{importError}</span>
          </div>
        )}

        <div className="bg-white border-2 border-slate-800 rounded p-4 space-y-3 overflow-x-auto">
          <div className="flex justify-between text-xs font-bold border-b-2 border-slate-800 pb-2">
            <div>
              {schoolInfo.institution} · {schoolInfo.directorate}
            </div>
            <div className="text-sm font-extrabold">
              {isFr ? (mode === 'weekly' ? "Feuille d'absence hebdomadaire" : "Feuille d'absence mi-hebdomadaire") : (mode === 'weekly' ? 'ورقة الغياب الأسبوعية' : 'ورقة الغياب نصف الأسبوعية')} — {selectedClass}
            </div>
            <div>{isFr ? 'Semaine : ' : 'الأسبوع: '}{weekLabel}</div>
          </div>

          <table className="w-full text-xs text-center border-collapse">
            <thead>
              <tr className="bg-slate-100">
                <th className="p-1.5 border border-slate-400" rowSpan={2}>
                  {isFr ? 'N°' : 'ر.ت'}
                </th>
                <th className="p-1.5 border border-slate-400 text-right min-w-[150px]" rowSpan={2}>
                  {isFr ? 'Nom et Prénom' : 'النسب والاسم'}
                </th>
                {activeDays.map((d) => (
                  <th key={d.dateStr} className="p-1.5 border border-slate-400" colSpan={2}>
                    <div>{d.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono font-normal">({d.displayDate})</div>
                  </th>
                ))}
              </tr>
              <tr className="bg-slate-50">
                {activeDays.map((d) => (
                  <React.Fragment key={d.dateStr}>
                    <th className="p-1 border border-slate-400 w-9">{isFr ? 'M' : 'ص'}</th>
                    <th className="p-1 border border-slate-400 w-9">{isFr ? 'S' : 'م'}</th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>
            <tbody>
              {classStudents.map((s, idx) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="p-1.5 border border-slate-300 tabular-nums">{idx + 1}</td>
                  <td className="p-1.5 border border-slate-300 text-right font-semibold">
                    <div className="flex items-center justify-between gap-1">
                      <span>
                        {s.lastName} {s.firstName}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenParentContact?.(s.id, selectedClass);
                        }}
                        className="no-print p-1 rounded hover:bg-emerald-100 text-slate-400 hover:text-emerald-700 transition-colors"
                        title={
                          isFr
                            ? 'Contacter le tuteur et enregistrer la réponse'
                            : 'الاتصال بولي الأمر وتدوين ما قاله'
                        }
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                  {activeDays.map((d) => {
                    const amMark = getCellMark(s.id, d, 'ص');
                    const pmMark = getCellMark(s.id, d, 'م');
                    const renderMarkLabel = (m: '' | 'u' | 'j' | 'l') => {
                      if (m === 'u') return isFr ? 'A' : 'غ';
                      if (m === 'j') return isFr ? 'J' : 'م';
                      if (m === 'l') return isFr ? 'R' : 'ت';
                      return '';
                    };
                    const getMarkClass = (m: '' | 'u' | 'j' | 'l') => {
                      if (m === 'u') return 'bg-red-100 text-red-700 hover:bg-red-200';
                      if (m === 'j') return 'bg-blue-100 text-blue-700 hover:bg-blue-200';
                      if (m === 'l') return 'bg-amber-100 text-amber-800 hover:bg-amber-200';
                      return 'hover:bg-slate-100';
                    };
                    return (
                      <React.Fragment key={d.dateStr}>
                        <td
                          onClick={() => toggleCell(s.id, d, 'ص')}
                          className={`p-1 border border-slate-300 cursor-pointer select-none font-bold transition-colors ${getMarkClass(amMark)}`}
                          title={`تسجيل / إلغاء غياب: ${s.lastName} - ${d.name} صباحاً`}
                        >
                          {renderMarkLabel(amMark)}
                        </td>
                        <td
                          onClick={() => toggleCell(s.id, d, 'م')}
                          className={`p-1 border border-slate-300 cursor-pointer select-none font-bold transition-colors ${getMarkClass(pmMark)}`}
                          title={`تسجيل / إلغاء غياب: ${s.lastName} - ${d.name} مساءً`}
                        >
                          {renderMarkLabel(pmMark)}
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="no-print flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-1">
            <span>
              {isFr ? 'Remarque : Cliquez sur une case (M = Matin / S = Soir) pour marquer une absence (A). Les données sont automatiquement synchronisées avec le registre mensuel.' : 'ملاحظة: انقر على أي خانة (ص = صباح / م = مساء) لتسجيل غياب (غ). يتم الحفظ والتزامن تلقائياً مع سجل الغياب الشهري وبطاقة التلميذ.'}
            </span>
            <span className="font-semibold text-slate-600">
              عدد تلاميذ القسم: {classStudents.length}
            </span>
          </div>
        </div>
      </div>
    </ModuleModal>
  );
};

/* 17. سجل تتبع تسليم الفروض */
export const HomeworkTrackingModule: React.FC<{
  items: HomeworkTrackingItem[];
  classes: string[];
  schoolInfo?: SchoolInfo;
  staffMembers?: StaffMember[];
  onAddItem: (item: HomeworkTrackingItem) => void;
  onEditItem?: (item: HomeworkTrackingItem) => void;
  onBulkImport?: (items: HomeworkTrackingItem[]) => void;
  onToggleDelivered: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}> = ({
  items,
  classes,
  schoolInfo,
  staffMembers = [],
  onAddItem,
  onEditItem,
  onBulkImport,
  onToggleDelivered,
  onDeleteItem,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const excelInputRef = useRef<HTMLInputElement>(null);

  const [teacherName, setTeacherName] = useState('');
  const [subject, setSubject] = useState('الرياضيات');
  const [className, setClassName] = useState(classes[0] ?? 'جذع مشترك علوم 1');
  const [term, setTerm] = useState<HomeworkTrackingItem['term']>('الفرض الأول');
  const [dueDate, setDueDate] = useState('2026-11-24');
  const [editingItem, setEditingItem] = useState<HomeworkTrackingItem | null>(null);

  const [filterClass, setFilterClass] = useState<string>('الكل');
  const [filterStatus, setFilterStatus] = useState<string>('الكل');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);

  // تصدير ورقة التتبع إلى Excel لملئها
  const handleExportExcel = () => {
    try {
      exportHomeworkTrackingExcel({
        items,
        schoolInfo,
        staffMembers,
        classes,
      });
      onNotify?.(
        isFr
          ? 'Feuille de suivi exportée avec succès vers Excel'
          : 'تم تصدير ورقة تتبع تسليم الفروض (Excel) لملئها بنجاح',
        'success'
      );
    } catch {
      onNotify?.('حدث خطأ أثناء تصدير ورقة التتبع إلى Excel.', 'info');
    }
  };

  // استيراد ورقة التتبع المعبأة من طرف المدير
  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const result = await parseHomeworkTrackingExcel(file, items);
      if (result.matchedCount === 0) {
        onNotify?.('لم يتم العثور على أسطر صالحة للتتبع في الملف المرفوع.', 'info');
        return;
      }

      if (onBulkImport) {
        onBulkImport(result.items);
      }
      onNotify?.(
        isFr
          ? `${result.matchedCount} devoirs importés et mis à jour avec succès`
          : `تم استيراد وتحديث ${result.matchedCount} فرضا بنجاح من ورقة Excel`,
        'success'
      );
    } catch (err) {
      onNotify?.(
        err instanceof Error ? err.message : 'تعذر قراءة ملف Excel. تأكد من سلامة الملف وصيغته.',
        'info'
      );
    }
  };

  const handlePrint = () => {
    printDocument({
      title: isFr ? 'Suivi_Remise_Devoirs' : 'سجل_تتبع_تسليم_الفروض',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherName.trim()) return;
    onAddItem({
      id: `HW-${Date.now()}`,
      teacherName: teacherName.trim(),
      subject,
      className,
      term,
      semester: 'الأسدوس الأول',
      dueDate,
      submittedDate: '',
      papersCount: 30,
      massarEntered: false,
      status: 'قيد الانتظار',
    });
    setTeacherName('');
    onNotify?.(`تمت إضافة فرض ${subject} (${className}) للتتبع`, 'success');
  };

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      const matchSearch =
        !q ||
        item.teacherName.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.className.toLowerCase().includes(q);
      const matchClass = filterClass === 'الكل' || item.className === filterClass;
      const matchStatus = filterStatus === 'الكل' || item.status === filterStatus;
      return matchSearch && matchClass && matchStatus;
    });
  }, [items, searchTerm, filterClass, filterStatus]);

  const stats = useMemo(() => {
    const total = items.length;
    const delivered = items.filter((i) => i.status === 'تم التسليم').length;
    const overdue = items.filter((i) => i.status === 'متأخر').length;
    const pending = items.filter((i) => i.status === 'قيد الانتظار').length;
    const massar = items.filter((i) => i.massarEntered).length;
    return { total, delivered, overdue, pending, massar };
  }, [items]);

  return (
    <ModuleModal
      title={t('homeworkTracking')}
      subtitle={
        language === 'fr'
          ? "Suivi de la remise des copies de devoirs et saisie des notes sur Massar (Exportation et Importation Excel)"
          : 'مراقبة تسليم أوراق التحرير ونقط المراقبة المستمرة في منظومة مسار مع التصدير والاستيراد من Excel'
      }
      maxWidthClass="max-w-6xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Hidden Excel input for director import */}
        <input
          type="file"
          ref={excelInputRef}
          accept=".xlsx,.xls,.csv"
          onChange={handleImportExcel}
          className="hidden"
        />

        {/* Action Header: Export for User, Import by Director, Print */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white p-3 border border-slate-300 rounded shadow-xs">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded cursor-pointer shadow-xs"
              title="تصدير ورقة التتبع لملئها من طرف المستخدم"
            >
              <Download className="w-4 h-4" />
              <span>{isFr ? 'Exporter la feuille (Excel)' : 'تصدير ورقة التتبع (Excel) لملئها'}</span>
            </button>

            <button
              type="button"
              onClick={() => excelInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shadow-xs"
              title="استيراد الورقة بعد ملئها من طرف المدير"
            >
              <Upload className="w-4 h-4" />
              <span>{isFr ? 'Importer depuis Excel' : 'استيراد ورقة التتبع (Excel)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-900 text-white rounded cursor-pointer shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Imprimer le registre' : 'طباعة السجل'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-amber-500 hover:bg-amber-600 text-slate-950 rounded cursor-pointer border border-amber-600"
          >
            <Plus className="w-4 h-4" />
            <span>{showAddForm ? (isFr ? 'Masquer formulaire' : 'إخفاء الإضافة') : (isFr ? '+ Nouveau devoir' : '+ إضافة فرض جديد')}</span>
          </button>
        </div>

        {/* KPI Dashboard */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          <div className="bg-white border border-slate-200 rounded p-2.5 text-center">
            <div className="text-[11px] font-bold text-slate-500">{isFr ? 'Total devoirs' : 'إجمالي الفروض'}</div>
            <div className="text-lg font-black text-slate-800 tabular-nums">{stats.total}</div>
          </div>
          <div className="bg-emerald-50 border border-emerald-200 rounded p-2.5 text-center">
            <div className="text-[11px] font-bold text-emerald-800">{isFr ? 'Remis' : 'تم التسليم'}</div>
            <div className="text-lg font-black text-emerald-700 tabular-nums">{stats.delivered}</div>
          </div>
          <div className="bg-red-50 border border-red-200 rounded p-2.5 text-center">
            <div className="text-[11px] font-bold text-red-800">{isFr ? 'En retard' : 'متأخر'}</div>
            <div className="text-lg font-black text-red-700 tabular-nums">{stats.overdue}</div>
          </div>
          <div className="bg-amber-50 border border-amber-200 rounded p-2.5 text-center">
            <div className="text-[11px] font-bold text-amber-800">{isFr ? 'En attente' : 'قيد الانتظار'}</div>
            <div className="text-lg font-black text-amber-700 tabular-nums">{stats.pending}</div>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded p-2.5 text-center">
            <div className="text-[11px] font-bold text-blue-800">{isFr ? 'Saisi sur Massar' : 'ممسوك في مسار'}</div>
            <div className="text-lg font-black text-blue-700 tabular-nums">{stats.massar}</div>
          </div>
        </div>

        {/* Add Form (Collapsible) */}
        {showAddForm && (
          <form
            onSubmit={handleSubmit}
            className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-slate-50 p-3.5 border border-slate-300 rounded animate-in fade-in duration-150"
          >
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">{isFr ? "Nom de l'enseignant(e)" : 'اسم الأستاذ(ة):'}</label>
              <input
                type="text"
                required
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                placeholder={isFr ? "Nom de l'enseignant(e)" : 'اسم الأستاذ(ة)...'}
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">{isFr ? 'Matière' : 'المادة:'}</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={isFr ? 'Matière' : 'المادة'}
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">{isFr ? 'Classe' : 'القسم:'}</label>
              <select
                value={className}
                onChange={(e) => setClassName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white"
              >
                {classes.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">{isFr ? 'Devoir' : 'الفرض:'}</label>
              <select
                value={term}
                onChange={(e) => setTerm(e.target.value as HomeworkTrackingItem['term'])}
                className="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white"
              >
                <option value="الفرض الأول">{isFr ? '1er Devoir' : 'الفرض الأول'}</option>
                <option value="الفرض الثاني">{isFr ? '2ème Devoir' : 'الفرض الثاني'}</option>
                <option value="الفرض الثالث">{isFr ? '3ème Devoir' : 'الفرض الثالث'}</option>
                <option value="الفرض الرابع">{isFr ? '4ème Devoir' : 'الفرض الرابع'}</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">{isFr ? 'Date limite' : 'آخر أجل:'}</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2.5 py-1 text-xs sm:text-sm border border-slate-300 rounded tabular-nums bg-white"
              />
            </div>
            <div className="sm:col-span-6 flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة إلى سجل التتبع</span>
              </button>
            </div>
          </form>
        )}

        {/* Filter and Search Bar */}
        <div className="no-print flex flex-wrap items-center gap-2.5 bg-white p-2.5 border border-slate-200 rounded text-xs">
          <div className="flex-1 min-w-[200px] relative">
            <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="بحث باسم الأستاذ، المادة، أو القسم..."
              className="w-full pr-8 pl-3 py-1.5 border border-slate-300 rounded text-xs"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-bold">القسم:</span>
            <select
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-semibold"
            >
              <option value="الكل">كل الأقسام</option>
              {classes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-bold">الوضعية:</span>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-semibold"
            >
              <option value="الكل">كل الوضعيات</option>
              <option value="تم التسليم">تم التسليم</option>
              <option value="متأخر">متأخر</option>
              <option value="قيد الانتظار">قيد الانتظار</option>
            </select>
          </div>

          {(searchTerm || filterClass !== 'الكل' || filterStatus !== 'الكل') && (
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setFilterClass('الكل');
                setFilterStatus('الكل');
              }}
              className="px-2 py-1 text-slate-500 hover:text-slate-800 cursor-pointer font-bold"
            >
              إلغاء الفلترة
            </button>
          )}
        </div>

        <div className="bg-white border border-slate-300 rounded overflow-hidden">
          <table className="w-full text-xs sm:text-sm text-right">
            <thead className="bg-slate-100 border-b">
              <tr>
                <th className="p-2.5">{isFr ? 'Enseignant' : 'الأستاذ(ة)'}</th>
                <th className="p-2.5">{isFr ? 'Matière' : 'المادة'}</th>
                <th className="p-2.5">{isFr ? 'Classe' : 'القسم'}</th>
                <th className="p-2.5">{isFr ? 'Devoir' : 'الفرض'}</th>
                <th className="p-2.5">{isFr ? 'Date limite' : 'آخر أجل'}</th>
                <th className="p-2.5">{isFr ? 'Date remise' : 'تاريخ التسليم'}</th>
                <th className="p-2.5">{isFr ? 'Saisie Massar' : 'مسك مسار'}</th>
                <th className="p-2.5">{isFr ? 'Statut' : 'الوضعية'}</th>
                <th className="p-2.5 no-print">{isFr ? 'Action' : 'إجراء'}</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    {isFr ? 'Aucun devoir trouvé.' : 'لا توجد فروض مسجلة تطابق معايير البحث والفلترة.'}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => (
                  <tr key={item.id} className="border-b hover:bg-slate-50">
                    <td className="p-2.5 font-bold">{item.teacherName}</td>
                    <td className="p-2.5">{item.subject}</td>
                    <td className="p-2.5">{item.className}</td>
                    <td className="p-2.5">{item.term}</td>
                    <td className="p-2.5 tabular-nums">{item.dueDate}</td>
                    <td className="p-2.5 tabular-nums">{item.submittedDate || '—'}</td>
                    <td className="p-2.5">{item.massarEntered ? (isFr ? 'Saisi' : 'تم المسك') : (isFr ? 'Non saisi' : 'لم يمسك')}</td>
                    <td className="p-2.5">
                      <span
                        className={`font-bold ${
                          item.status === 'تم التسليم'
                            ? 'text-emerald-700'
                            : item.status === 'متأخر'
                            ? 'text-red-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {isFr ? (item.status === 'تم التسليم' ? 'Remis' : item.status === 'متأخر' ? 'En retard' : 'En attente') : item.status}
                      </span>
                    </td>
                    <td className="p-2.5 no-print">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleDelivered(item.id)}
                          className="p-1.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-300 hover:bg-emerald-100 cursor-pointer"
                          title={isFr ? 'Confirmer la remise et la saisie' : 'تأكيد التسليم والمسك'}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </button>
                        {onEditItem && (
                          <button
                            type="button"
                            onClick={() => setEditingItem(item)}
                            className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                            title={isFr ? 'Modifier' : 'تعديل'}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(isFr ? 'Voulez-vous vraiment supprimer cet enregistrement ?' : 'هل أنت متأكد من حذف هذا التسجيل؟')) {
                              onDeleteItem(item.id);
                            }
                          }}
                          className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                          title={isFr ? 'Supprimer' : 'حذف'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {editingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-base text-slate-900">
                  {isFr ? 'Modifier le suivi du devoir' : 'تعديل تتبع تسليم الفرض'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? "Nom de l'enseignant(e)" : 'اسم الأستاذ(ة)'}</label>
                  <input
                    type="text"
                    value={editingItem.teacherName}
                    onChange={(e) => setEditingItem({ ...editingItem, teacherName: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded font-semibold text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Matière' : 'المادة'}</label>
                  <input
                    type="text"
                    value={editingItem.subject}
                    onChange={(e) => setEditingItem({ ...editingItem, subject: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Classe' : 'القسم'}</label>
                  <select
                    value={editingItem.className}
                    onChange={(e) => setEditingItem({ ...editingItem, className: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
                  >
                    {classes.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Devoir' : 'الفرض'}</label>
                  <select
                    value={editingItem.term}
                    onChange={(e) => setEditingItem({ ...editingItem, term: e.target.value as HomeworkTrackingItem['term'] })}
                    className="w-full px-3 py-2 border border-slate-300 rounded bg-white"
                  >
                    <option value="الفرض الأول">{isFr ? '1er Devoir' : 'الفرض الأول'}</option>
                    <option value="الفرض الثاني">{isFr ? '2ème Devoir' : 'الفرض الثاني'}</option>
                    <option value="الفرض الثالث">{isFr ? '3ème Devoir' : 'الفرض الثالث'}</option>
                    <option value="الفرض الرابع">{isFr ? '4ème Devoir' : 'الفرض الرابع'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Statut' : 'الوضعية'}</label>
                  <select
                    value={editingItem.status}
                    onChange={(e) => setEditingItem({ ...editingItem, status: e.target.value as HomeworkTrackingItem['status'] })}
                    className="w-full px-3 py-2 border border-slate-300 rounded bg-white font-semibold"
                  >
                    <option value="قيد الانتظار">{isFr ? 'En attente' : 'قيد الانتظار'}</option>
                    <option value="تم التسليم">{isFr ? 'Remis' : 'تم التسليم'}</option>
                    <option value="متأخر">{isFr ? 'En retard' : 'متأخر'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Date limite' : 'آخر أجل'}</label>
                  <input
                    type="date"
                    value={editingItem.dueDate}
                    onChange={(e) => setEditingItem({ ...editingItem, dueDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Date de remise' : 'تاريخ التسليم'}</label>
                  <input
                    type="date"
                    value={editingItem.submittedDate || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, submittedDate: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded tabular-nums"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                  <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={editingItem.massarEntered}
                      onChange={(e) => setEditingItem({ ...editingItem, massarEntered: e.target.checked })}
                      className="w-4 h-4 rounded text-blue-600 cursor-pointer"
                    />
                    <span>{isFr ? 'Saisi sur Massar' : 'تم مسك النقط في منظومة مسار'}</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onEditItem && editingItem.teacherName.trim()) {
                      onEditItem(editingItem);
                      setEditingItem(null);
                    }
                  }}
                  className="px-4 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  {isFr ? 'Enregistrer les modifications' : 'حفظ التعديلات'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
