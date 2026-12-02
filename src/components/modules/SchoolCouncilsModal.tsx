import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarClock,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Users,
} from 'lucide-react';
import { COUNCIL_OFFICIAL_SPECS } from '../../data/initialData';
import type {
  CouncilMeeting,
  CouncilMember,
  CouncilType,
  SchoolInfo,
} from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';
import { FEATURES } from '../../config/buildConfig';

interface SchoolCouncilsModalProps {
  members: CouncilMember[];
  meetings: CouncilMeeting[];
  schoolInfo: SchoolInfo;
  onAddMember: (member: CouncilMember) => void;
  onDeleteMember: (id: string) => void;
  onAddMeeting: (meeting: CouncilMeeting) => void;
  onUpdateMeeting: (meeting: CouncilMeeting) => void;
  onDeleteMeeting: (id: string) => void;
  onResetOfficialCouncils: () => void;
  onClose: () => void;
}

const COUNCIL_TYPES: CouncilType[] = [
  'مجلس التدبير',
  'المجلس التربوي',
  'المجالس التعليمية',
  'مجالس الأقسام',
];

export const SchoolCouncilsModule: React.FC<SchoolCouncilsModalProps> = ({
  members,
  meetings,
  schoolInfo,
  onAddMember,
  onDeleteMember,
  onAddMeeting,
  onUpdateMeeting,
  onDeleteMeeting,
  onResetOfficialCouncils,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';

  const formatCouncilName = (ct: string) => {
    if (!isFr) return ct;
    switch (ct) {
      case 'مجلس التدبير': return 'Conseil de Gestion';
      case 'المجلس التربوي': return 'Conseil Pédagogique';
      case 'المجالس التعليمية': return "Conseils d'Enseignement";
      case 'مجالس الأقسام': return 'Conseils de Classe';
      case 'الكل': return 'Tous';
      default: return ct;
    }
  };
  const [selectedCouncil, setSelectedCouncil] = useState<'الكل' | CouncilType>('الكل');
  const [activeTab, setActiveTab] = useState<'meetings' | 'members' | 'duties'>('meetings');
  const [previewMeeting, setPreviewMeeting] = useState<CouncilMeeting | null>(
    meetings[0] ?? null
  );

  // New Meeting Form
  const [mCouncil, setMCouncil] = useState<CouncilType>('مجلس التدبير');
  const [mTitle, setMTitle] = useState('');
  const [mDate, setMDate] = useState('2026-11-26');
  const [mTime, setMTime] = useState('15:00');
  const [mRoom, setMRoom] = useState('قاعة الاجتماعات');
  const [mAgenda, setMAgenda] = useState('');

  // New Member Form
  const [memCouncil, setMemCouncil] = useState<CouncilType>('مجلس التدبير');
  const [memName, setMemName] = useState('');
  const [memRole, setMemRole] = useState('');
  const [memRep, setMemRep] = useState('هيئة التدريس');
  const [memPhone, setMemPhone] = useState('');

  const filteredMeetings = useMemo(
    () =>
      meetings
        .filter((m) => (selectedCouncil === 'الكل' ? true : m.councilType === selectedCouncil))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [meetings, selectedCouncil]
  );

  const filteredMembers = useMemo(
    () =>
      members.filter((m) =>
        selectedCouncil === 'الكل' ? true : m.councilType === selectedCouncil
      ),
    [members, selectedCouncil]
  );

  const specsToShow = useMemo(
    () =>
      selectedCouncil === 'الكل'
        ? COUNCIL_TYPES.map((ct) => COUNCIL_OFFICIAL_SPECS[ct])
        : [COUNCIL_OFFICIAL_SPECS[selectedCouncil]],
    [selectedCouncil]
  );

  const handleCreateMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    const item: CouncilMeeting = {
      id: `MEET-${Date.now()}`,
      councilType: mCouncil,
      title: mTitle.trim(),
      date: mDate,
      time: mTime,
      room: mRoom.trim() || 'قاعة الاجتماعات',
      agenda: mAgenda.trim() || '1. مدارسة النقط المدرجة في جدول الأعمال',
      decisions: '',
      status: 'مبرمج',
    };
    onAddMeeting(item);
    setPreviewMeeting(item);
    setMTitle('');
    setMAgenda('');
  };

  const handleCreateMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memName.trim() || !memRole.trim()) return;
    onAddMember({
      id: `CM-${Date.now()}`,
      councilType: memCouncil,
      name: memName.trim(),
      role: memRole.trim(),
      representativeOf: memRep.trim() || 'الأطر التربوية',
      phone: memPhone.trim() || '0660000000',
    });
    setMemName('');
    setMemRole('');
    setMemPhone('');
  };

  return (
    <ModuleModal
      title={
        language === 'fr'
          ? "Conseils d'Établissement (Décret n° 2.02.376)"
          : 'مجالس المؤسسة (المرسوم رقم 2.02.376)'
      }
      subtitle={
        language === 'fr'
          ? `Composition officielle, attributions légales et procès-verbaux — ${schoolInfo.institution}`
          : `التشكيلة الرسمية، المهام القانونية، والاجتماعات والمحاضر — ${schoolInfo.institution}`
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Council Overview KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {COUNCIL_TYPES.map((ct) => {
            const ctMeetings = meetings.filter((m) => m.councilType === ct).length;
            const ctMembers = members.filter((m) => m.councilType === ct).length;
            return (
              <button
                key={ct}
                type="button"
                onClick={() => setSelectedCouncil(selectedCouncil === ct ? 'الكل' : ct)}
                className={`text-right p-3 rounded border transition-colors cursor-pointer ${
                  selectedCouncil === ct
                    ? 'bg-amber-50 border-amber-500 ring-1 ring-amber-400'
                    : 'bg-white border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-slate-900">{formatCouncilName(ct)}</span>
                  <Building2 className="w-4 h-4 text-[#a4463f]" />
                </div>
                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                  <span>{isFr ? `${ctMembers} membre(s)` : `${ctMembers} عضو`}</span>
                  <span className="font-bold text-blue-800">{isFr ? `${ctMeetings} réunion(s)` : `${ctMeetings} اجتماعات`}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Council Filter & View Switcher */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 bg-white p-3 border border-slate-300 rounded">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['الكل', ...COUNCIL_TYPES] as const).map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => setSelectedCouncil(ct)}
                className={`px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                  selectedCouncil === ct
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {formatCouncilName(ct)}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('meetings')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                activeTab === 'meetings'
                  ? 'bg-[#a4463f] text-white border-[#7e2822]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              <CalendarClock className="w-4 h-4" />
              <span>{isFr ? `Réunions (${filteredMeetings.length})` : `الاجتماعات (${filteredMeetings.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('members')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                activeTab === 'members'
                  ? 'bg-[#a4463f] text-white border-[#7e2822]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>{isFr ? `Membres (${filteredMembers.length})` : `الأعضاء (${filteredMembers.length})`}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('duties')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                activeTab === 'duties'
                  ? 'bg-[#a4463f] text-white border-[#7e2822]'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>{isFr ? 'Missions & Attributions' : 'المهام والاختصاصات'}</span>
            </button>
            {FEATURES.councilsEdit && (
              <button
                type="button"
                onClick={onResetOfficialCouncils}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded cursor-pointer"
                title="استعادة البيانات الرسمية وفق المرسوم 2.02.376"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isFr ? 'Rétablir composition officielle' : 'استعادة التشكيلة الرسمية'}</span>
              </button>
            )}
          </div>
        </div>

        {activeTab === 'meetings' && (
          <div className="space-y-4">
            {/* Schedule New Meeting Form */}
            {FEATURES.councilsEdit && (
              <form
                onSubmit={handleCreateMeeting}
                className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white p-3.5 border border-slate-300 rounded"
              >
                <select
                  value={mCouncil}
                  onChange={(e) => setMCouncil(e.target.value as CouncilType)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  {COUNCIL_TYPES.map((ct) => (
                    <option key={ct} value={ct}>
                      {formatCouncilName(ct)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={mTitle}
                  onChange={(e) => setMTitle(e.target.value)}
                  placeholder={isFr ? "Objet de la réunion..." : 'موضوع الاجتماع...'}
                  className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="date"
                  value={mDate}
                  onChange={(e) => setMDate(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                />
                <input
                  type="time"
                  value={mTime}
                  onChange={(e) => setMTime(e.target.value)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isFr ? 'Planifier réunion' : 'برمجة اجتماع'}</span>
                </button>
                <input
                  type="text"
                  value={mRoom}
                  onChange={(e) => setMRoom(e.target.value)}
                  placeholder={isFr ? 'Salle' : 'القاعة'}
                  className="sm:col-span-2 px-3 py-1.5 text-xs border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={mAgenda}
                  onChange={(e) => setMAgenda(e.target.value)}
                  placeholder={isFr ? "Points de l'ordre du jour..." : 'نقط جدول الأعمال...'}
                  className="sm:col-span-4 px-3 py-1.5 text-xs border border-slate-300 rounded"
                />
              </form>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Meetings Table */}
              <div className="no-print bg-white border border-slate-300 rounded overflow-hidden">
                <div className="flex items-center justify-between px-3 py-2 bg-slate-100 border-b">
                  <span className="text-xs font-bold text-slate-700">{isFr ? 'Registre des réunions' : 'سجل الاجتماعات'}</span>
                  {FEATURES.councilsPrintExport && (
                    <button
                      type="button"
                      onClick={() =>
                        exportRowsToExcel(
                          filteredMeetings.map((m) => ({
                            'المجلس': m.councilType,
                            'الموضوع': m.title,
                            'التاريخ': m.date,
                            'الساعة': m.time,
                            'القاعة': m.room,
                            'الحالة': m.status,
                            'المقررات': m.decisions,
                          })),
                          'اجتماعات_المجالس',
                          'سجل_اجتماعات_مجالس_المؤسسة.xlsx'
                        )
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
                    </button>
                  )}
                </div>
                <div className="divide-y divide-slate-200 max-h-[50vh] overflow-y-auto">
                  {filteredMeetings.map((m) => (
                    <div
                      key={m.id}
                      onClick={() => setPreviewMeeting(m)}
                      className={`p-3 cursor-pointer transition-colors ${
                        previewMeeting?.id === m.id ? 'bg-amber-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold text-blue-800">{formatCouncilName(m.councilType)}</span>
                          <div className="font-bold text-sm text-slate-900">{m.title}</div>
                          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                            {m.date} · {m.time} · {m.room}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`text-xs font-bold ${
                              m.status === 'منعقد' ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isFr ? (m.status === 'منعقد' ? 'Tenu' : 'Programmé') : m.status}
                          </span>
                          {FEATURES.councilsEdit && (
                            <>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const next: CouncilMeeting = {
                                    ...m,
                                    status: m.status === 'منعقد' ? 'مبرمج' : 'منعقد',
                                  };
                                  onUpdateMeeting(next);
                                  if (previewMeeting?.id === m.id) setPreviewMeeting(next);
                                }}
                                className="p-1 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                                title="تغيير الحالة (منعقد / مبرمج)"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteMeeting(m.id);
                                  if (previewMeeting?.id === m.id) setPreviewMeeting(null);
                                }}
                                className="p-1 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                                title="حذف الاجتماع"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Meeting Minutes / Printable Card */}
              <div className="bg-white border-2 border-slate-800 rounded p-5 space-y-3">
                {previewMeeting ? (
                  <>
                    <div className="flex justify-between text-xs font-bold border-b-2 border-slate-800 pb-2.5">
                      <div>
                        <div>{schoolInfo.academy}</div>
                        <div>{schoolInfo.directorate}</div>
                        <div>{schoolInfo.institution}</div>
                      </div>
                      <div className="text-left">
                        <div>{formatCouncilName(previewMeeting.councilType)}</div>
                        <div className="tabular-nums">{isFr ? 'Date : ' : 'التاريخ: '}{previewMeeting.date}</div>
                        <div className="tabular-nums">{isFr ? 'Heure : ' : 'الساعة: '}{previewMeeting.time}</div>
                      </div>
                    </div>

                    <div className="text-center font-extrabold text-base py-1.5 bg-slate-100 border border-slate-300 rounded">
                      {isFr ? (previewMeeting.status === 'منعقد' ? 'Procès-verbal de réunion - ' : 'Convocation à la réunion - ') : (previewMeeting.status === 'منعقد' ? 'محضر اجتماع ' : 'استدعاء لاجتماع ')}
                      {formatCouncilName(previewMeeting.councilType)}
                    </div>

                    <div className="text-sm space-y-2">
                      <div>
                        <span className="font-bold text-slate-600">{isFr ? 'Objet : ' : 'الموضوع: '}</span>
                        <strong>{previewMeeting.title}</strong>
                      </div>
                      <div>
                        <span className="font-bold text-slate-600">{isFr ? 'Lieu : ' : 'المكان: '}</span>
                        <span>{previewMeeting.room}</span>
                      </div>
                      <div>
                        <div className="font-bold text-slate-600 mb-1">{isFr ? 'Ordre du jour :' : 'جدول الأعمال:'}</div>
                        <textarea
                          rows={3}
                          value={previewMeeting.agenda}
                          readOnly={!FEATURES.councilsEdit}
                          onChange={(e) => {
                            if (!FEATURES.councilsEdit) return;
                            const updated = { ...previewMeeting, agenda: e.target.value };
                            setPreviewMeeting(updated);
                            onUpdateMeeting(updated);
                          }}
                          className={`w-full p-2 text-xs border border-slate-300 rounded ${
                            FEATURES.councilsEdit ? 'bg-slate-50' : 'bg-slate-100 cursor-not-allowed text-slate-700'
                          }`}
                        />
                      </div>
                      <div>
                        <div className="font-bold text-slate-600 mb-1">{isFr ? 'Décisions et recommandations :' : 'المقررات والتوصيات:'}</div>
                        <textarea
                          rows={3}
                          value={previewMeeting.decisions}
                          readOnly={!FEATURES.councilsEdit}
                          onChange={(e) => {
                            if (!FEATURES.councilsEdit) return;
                            const updated = { ...previewMeeting, decisions: e.target.value };
                            setPreviewMeeting(updated);
                            onUpdateMeeting(updated);
                          }}
                          placeholder={isFr ? 'Enregistrez les décisions du conseil ici...' : 'سجل خلاصات وقرارات المجلس هنا...'}
                          className={`w-full p-2 text-xs border border-slate-300 rounded ${
                            FEATURES.councilsEdit ? 'bg-white' : 'bg-slate-100 cursor-not-allowed text-slate-700'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="pt-3 flex items-center justify-between text-xs font-bold border-t border-slate-300">
                      <span>{isFr ? 'Signature du Président / Rapporteur' : 'توقيع رئيس المجلس / مقرر الجلسة'}</span>
                      {FEATURES.councilsPrintExport && (
                        <button
                          type="button"
                          onClick={() =>
                            printDocument({
                              title: `محضر_${previewMeeting.title}`,
                            })
                          }
                          className="no-print inline-flex items-center gap-1 px-3 py-1.5 bg-amber-400 text-slate-950 border border-slate-900 rounded cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{isFr ? 'Imprimer PV / Convocation' : 'طباعة المحضر / الاستدعاء'}</span>
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="py-16 text-center text-slate-500 text-sm">
                    {isFr ? 'Sélectionnez une réunion pour afficher le PV ou modifier les décisions.' : 'اختر اجتماعاً من القائمة لمعاينة المحضر أو تعديل القرارات.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'members' && (
          <div className="space-y-4">
            {/* Add Member Form */}
            {FEATURES.councilsEdit && (
              <form
                onSubmit={handleCreateMember}
                className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white p-3.5 border border-slate-300 rounded"
              >
                <select
                  value={memCouncil}
                  onChange={(e) => setMemCouncil(e.target.value as CouncilType)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded bg-white font-semibold"
                >
                  {COUNCIL_TYPES.map((ct) => (
                    <option key={ct} value={ct}>
                      {ct}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={memName}
                  onChange={(e) => setMemName(e.target.value)}
                  placeholder={isFr ? 'Nom complet du membre...' : 'الاسم الكامل للعضو...'}
                  className="px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="text"
                  required
                  value={memRole}
                  onChange={(e) => setMemRole(e.target.value)}
                  placeholder={isFr ? 'Fonction dans le conseil' : 'الصفة داخل المجلس'}
                  className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
                />
                <input
                  type="text"
                  value={memPhone}
                  onChange={(e) => setMemPhone(e.target.value)}
                  placeholder={isFr ? 'N° Téléphone' : 'رقم الهاتف'}
                  className="px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isFr ? 'Ajouter un membre' : 'إضافة عضو'}</span>
                </button>
                <input
                  type="text"
                  value={memRep}
                  onChange={(e) => setMemRep(e.target.value)}
                  placeholder={isFr ? 'Collège représenté (Administration, Enseignants, Parents...)' : 'الفئة الممثلة (الإدارة التربوية، هيئة التدريس، جمعية الآباء...)'}
                  className="sm:col-span-6 px-3 py-1.5 text-xs border border-slate-300 rounded"
                />
              </form>
            )}

            <div className="bg-white border border-slate-300 rounded overflow-hidden">
              <div className="no-print flex items-center justify-between px-3 py-2 bg-slate-100 border-b">
                <span className="text-xs font-bold text-slate-700">
                  {isFr ? `Liste des membres (${filteredMembers.length})` : `لائحة أعضاء المجالس (${filteredMembers.length})`}
                </span>
                {FEATURES.councilsPrintExport && (
                  <button
                    type="button"
                    onClick={() =>
                      exportRowsToExcel(
                        filteredMembers.map((m, idx) => ({
                          'ر.ت': idx + 1,
                          'المجلس': m.councilType,
                          'الاسم الكامل': m.name,
                          'الصفة': m.role,
                          'يمثل فئة': m.representativeOf,
                          'الهاتف': m.phone,
                        })),
                        'أعضاء_المجالس',
                        'لائحة_أعضاء_مجالس_المؤسسة.xlsx'
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>تصدير Excel</span>
                  </button>
                )}
              </div>
              <table className="w-full text-xs sm:text-sm text-right">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="p-2.5">{isFr ? 'Conseil' : 'المجلس'}</th>
                    <th className="p-2.5">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                    <th className="p-2.5">{isFr ? 'Fonction' : 'الصفة / المهمة'}</th>
                    <th className="p-2.5">{isFr ? 'Collège représenté' : 'يمثل فئة'}</th>
                    <th className="p-2.5">{isFr ? 'Téléphone' : 'الهاتف'}</th>
                    <th className="p-2.5 no-print">{isFr ? 'Suppr.' : 'حذف'}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredMembers.map((m) => (
                    <tr key={m.id} className="border-b hover:bg-slate-50">
                      <td className="p-2.5 font-bold text-blue-800">{formatCouncilName(m.councilType)}</td>
                      <td className="p-2.5 font-bold">{m.name}</td>
                      <td className="p-2.5">{m.role}</td>
                      <td className="p-2.5 text-slate-600">{m.representativeOf}</td>
                      <td className="p-2.5 font-mono tabular-nums">{m.phone}</td>
                      <td className="p-2.5 no-print">
                        {FEATURES.councilsEdit ? (
                          <button
                            type="button"
                            onClick={() => onDeleteMember(m.id)}
                            className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'duties' && (
          <div className="space-y-4">
            {specsToShow.map((spec) => (
              <div
                key={spec.councilType}
                className="bg-white border border-slate-300 rounded p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                  <h3 className="text-base font-extrabold text-[#9c1c1c]">{formatCouncilName(spec.councilType)}</h3>
                  <span className="text-xs font-bold text-blue-800">{spec.articles}</span>
                </div>
                <div className="text-xs bg-amber-50 border border-amber-200 px-3 py-2 rounded">
                  <strong>{isFr ? "Périodicité des réunions :" : "دورية الاجتماعات:"}</strong> {spec.frequency}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div>
                    <h4 className="font-bold text-slate-900 mb-1.5">
                      {isFr ? 'Composition légale (Secondaire qualifiant) :' : 'التشكيلة القانونية (السلك الثانوي التأهيلي):'}
                    </h4>
                    <ul className="list-disc pr-5 space-y-1 text-slate-700">
                      {spec.compositionSummary.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 mb-1.5">{isFr ? 'Missions et attributions :' : 'المهام والاختصاصات:'}</h4>
                    <ul className="list-disc pr-5 space-y-1 text-slate-700">
                      {spec.duties.map((duty) => (
                        <li key={duty}>{duty}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
