import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarPlus,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  Edit,
  X,
} from 'lucide-react';
import type { ClubActivity, EducationalClub, SchoolInfo, Student } from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface EducationalClubsModalProps {
  clubs: EducationalClub[];
  students: Student[];
  schoolInfo: SchoolInfo;
  onAddClub: (club: EducationalClub) => void;
  onUpdateClub: (club: EducationalClub) => void;
  onDeleteClub: (id: string) => void;
  onClose: () => void;
}

export const EducationalClubsModule: React.FC<EducationalClubsModalProps> = ({
  clubs,
  students,
  schoolInfo,
  onAddClub,
  onUpdateClub,
  onDeleteClub,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const [selectedClubId, setSelectedClubId] = useState<string>(clubs[0]?.id ?? '');
  const [activeTab, setActiveTab] = useState<'members' | 'activities'>('members');

  // New Club Form
  const [clubName, setClubName] = useState('');
  const [clubField, setClubField] = useState(isFr ? 'Culture & Arts' : 'الثقافة والفنون');
  const [coordinator, setCoordinator] = useState('');
  const [schedule, setSchedule] = useState(isFr ? 'Samedi 10:00 - 12:00' : 'السبت 10:00 - 12:00');
  const [room, setRoom] = useState(isFr ? 'Salle polyvalente' : 'قاعة الأنشطة');

  // Add Member Filter
  const [studentQuery, setStudentQuery] = useState('');
  const [classFilter, setClassFilter] = useState('الكل');

  // Add Activity Form
  const [actTitle, setActTitle] = useState('');
  const [actDate, setActDate] = useState('2026-12-05');
  const [actAudience, setActAudience] = useState(isFr ? 'Tous les niveaux' : 'جميع المستويات');
  const [editingClub, setEditingClub] = useState<EducationalClub | null>(null);
  const [editingActivity, setEditingActivity] = useState<ClubActivity | null>(null);

  const classes = useMemo(
    () => ['الكل', ...Array.from(new Set(students.map((s) => s.className)))],
    [students]
  );

  const selectedClub = useMemo(
    () => clubs.find((c) => c.id === selectedClubId) ?? clubs[0] ?? null,
    [clubs, selectedClubId]
  );

  const studentMap = useMemo(() => {
    const m = new Map<string, Student>();
    students.forEach((s) => m.set(s.id, s));
    return m;
  }, [students]);

  const clubMembers = useMemo(() => {
    if (!selectedClub) return [];
    return selectedClub.memberIds
      .map((id) => studentMap.get(id))
      .filter((s): s is Student => Boolean(s));
  }, [selectedClub, studentMap]);

  const candidateStudents = useMemo(() => {
    if (!selectedClub) return [];
    const memberSet = new Set(selectedClub.memberIds);
    const q = studentQuery.trim().toLowerCase();
    return students
      .filter((s) => !memberSet.has(s.id))
      .filter((s) => (classFilter === 'الكل' ? true : s.className === classFilter))
      .filter((s) => {
        if (!q) return true;
        return (
          `${s.lastName} ${s.firstName}`.toLowerCase().includes(q) ||
          s.massarCode.toLowerCase().includes(q)
        );
      })
      .slice(0, 25);
  }, [students, selectedClub, studentQuery, classFilter]);

  const totals = useMemo(() => {
    const totalMembers = clubs.reduce((acc, c) => acc + c.memberIds.length, 0);
    const totalActivities = clubs.reduce((acc, c) => acc + c.activities.length, 0);
    const doneActivities = clubs.reduce(
      (acc, c) => acc + c.activities.filter((a) => a.status === 'منجز').length,
      0
    );
    return { totalMembers, totalActivities, doneActivities };
  }, [clubs]);

  const handleCreateClub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clubName.trim() || !coordinator.trim()) return;
    const newClub: EducationalClub = {
      id: `CLUB-${Date.now()}`,
      name: clubName.trim(),
      field: clubField,
      coordinator: coordinator.trim(),
      meetingSchedule: schedule.trim() || 'السبت صباحاً',
      room: room.trim() || 'قاعة الأنشطة',
      status: 'نشط',
      memberIds: [],
      activities: [],
    };
    onAddClub(newClub);
    setSelectedClubId(newClub.id);
    setClubName('');
    setCoordinator('');
  };

  const handleAddMember = (studentId: string) => {
    if (!selectedClub) return;
    if (selectedClub.memberIds.includes(studentId)) return;
    onUpdateClub({
      ...selectedClub,
      memberIds: [...selectedClub.memberIds, studentId],
    });
  };

  const handleRemoveMember = (studentId: string) => {
    if (!selectedClub) return;
    onUpdateClub({
      ...selectedClub,
      memberIds: selectedClub.memberIds.filter((id) => id !== studentId),
    });
  };

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClub || !actTitle.trim()) return;
    const newAct: ClubActivity = {
      id: `ACT-${Date.now()}`,
      title: actTitle.trim(),
      date: actDate,
      targetAudience: actAudience.trim() || 'جميع المستويات',
      status: 'مبرمج',
    };
    onUpdateClub({
      ...selectedClub,
      activities: [newAct, ...selectedClub.activities],
    });
    setActTitle('');
  };

  const handleToggleActivityStatus = (actId: string) => {
    if (!selectedClub) return;
    onUpdateClub({
      ...selectedClub,
      activities: selectedClub.activities.map((a) =>
        a.id === actId ? { ...a, status: a.status === 'منجز' ? 'مبرمج' : 'منجز' } : a
      ),
    });
  };

  const handleDeleteActivity = (actId: string) => {
    if (!selectedClub) return;
    onUpdateClub({
      ...selectedClub,
      activities: selectedClub.activities.filter((a) => a.id !== actId),
    });
  };

  return (
    <ModuleModal
      title={t('educationalClubs')}
      subtitle={
        language === 'fr'
          ? `Gestion des clubs éducatifs, liste des adhérents et programme des activités — ${schoolInfo.institution}`
          : `تدبير الأندية التربوية، لوائح المنخرطين، وبرنامج الأنشطة — ${schoolInfo.institution}`
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Top KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Clubs actifs' : 'عدد الأندية المفعّلة'}</div>
            <div className="text-2xl font-extrabold text-slate-900 tabular-nums">{clubs.length}</div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Total adhérents' : 'مجموع المنخرطين'}</div>
            <div className="text-2xl font-extrabold text-blue-800 tabular-nums">
              {totals.totalMembers}
            </div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Activités réalisées' : 'الأنشطة المنجزة'}</div>
            <div className="text-2xl font-extrabold text-emerald-700 tabular-nums">
              {totals.doneActivities}
            </div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-xs text-slate-500">{isFr ? 'Total activités' : 'إجمالي الأنشطة المسجلة'}</div>
            <div className="text-2xl font-extrabold text-amber-700 tabular-nums">
              {totals.totalActivities}
            </div>
          </div>
        </div>

        {/* Create New Club Form */}
        <form
          onSubmit={handleCreateClub}
          className="no-print grid grid-cols-1 sm:grid-cols-6 gap-2.5 bg-white p-3.5 border border-slate-300 rounded"
        >
          <input
            type="text"
            required
            value={clubName}
            onChange={(e) => setClubName(e.target.value)}
            placeholder={isFr ? 'Nom du nouveau club...' : 'اسم النادي الجديد...'}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <select
            value={clubField}
            onChange={(e) => setClubField(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded bg-white"
          >
            <option value="البيئة والصحة">{isFr ? 'Environnement & Santé' : 'البيئة والصحة'}</option>
            <option value="الثقافة والفنون">{isFr ? 'Culture & Arts' : 'الثقافة والفنون'}</option>
            <option value="المواطنة والسلوك المدني">{isFr ? 'Citoyenneté & Civisme' : 'المواطنة والسلوك المدني'}</option>
            <option value="العلوم والتكنولوجيا">{isFr ? 'Sciences & Technologies' : 'العلوم والتكنولوجيا'}</option>
            <option value="الرياضة والتربية البدنية">{isFr ? 'Sport & Éducation physique' : 'الرياضة والتربية البدنية'}</option>
          </select>
          <input
            type="text"
            required
            value={coordinator}
            onChange={(e) => setCoordinator(e.target.value)}
            placeholder={isFr ? "Nom de l'enseignant(e) animateur(trice)" : "اسم الأستاذ(ة) المؤطر(ة)"}
            className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isFr ? 'Créer un club' : 'إحداث نادٍ'}</span>
          </button>
          <input
            type="text"
            value={schedule}
            onChange={(e) => setSchedule(e.target.value)}
            placeholder={isFr ? 'Horaires des séances' : 'توقيت الاشتغال'}
            className="sm:col-span-3 px-3 py-1.5 text-xs border border-slate-300 rounded"
          />
          <input
            type="text"
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder={isFr ? 'Salle / Espace' : 'القاعة / الفضاء'}
            className="sm:col-span-3 px-3 py-1.5 text-xs border border-slate-300 rounded"
          />
        </form>

        {/* Main Split: Club List + Club Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Clubs Directory */}
          <div className="no-print bg-white border border-slate-300 rounded p-3 space-y-2 max-h-[58vh] overflow-y-auto">
            <h3 className="text-xs font-bold text-slate-600 border-b pb-2">
              {isFr ? `Liste des clubs éducatifs (${clubs.length})` : `لائحة الأندية التربوية (${clubs.length})`}
            </h3>
            {clubs.map((c) => {
              const isSelected = selectedClub?.id === c.id;
              return (
                <div
                  key={c.id}
                  onClick={() => setSelectedClubId(c.id)}
                  className={`p-3 rounded border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-amber-50 border-amber-500'
                      : 'bg-slate-50 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">{c.name}</div>
                      <div className="text-xs text-blue-800 font-semibold mt-0.5">{c.field}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingClub(c);
                        }}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
                        title={isFr ? 'Modifier le club' : 'تعديل النادي'}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(isFr ? 'Voulez-vous vraiment supprimer ce club ?' : 'هل أنت متأكد من حذف هذا النادي وجميع أنشطته؟')) {
                            onDeleteClub(c.id);
                          }
                        }}
                        className="p-1 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                        title={isFr ? 'Supprimer le club' : 'حذف النادي'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-1">
                    <span>{isFr ? `Animateur: ${c.coordinator}` : `المؤطر(ة): ${c.coordinator}`}</span>
                    <span className="font-bold text-slate-800 tabular-nums">
                      {isFr ? `${c.memberIds.length} adhérent(s)` : `${c.memberIds.length} منخرط(ة)`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Club Details */}
          <div className="lg:col-span-2 bg-white border border-slate-300 rounded p-4 space-y-4">
            {selectedClub ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-amber-600" />
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {selectedClub.name}
                      </h3>
                    </div>
                    <div className="text-xs text-slate-600 mt-1 space-x-2 space-x-reverse">
                      <span>{isFr ? 'Domaine:' : 'المجال:'} <strong>{selectedClub.field}</strong></span>
                      <span>·</span>
                      <span>{isFr ? 'Animateur(trice):' : 'المؤطر(ة):'} <strong>{selectedClub.coordinator}</strong></span>
                      <span>·</span>
                      <span>{isFr ? 'Horaires:' : 'التوقيت:'} <strong>{selectedClub.meetingSchedule}</strong></span>
                      <span>·</span>
                      <span>{isFr ? 'Espace:' : 'الفضاء:'} <strong>{selectedClub.room}</strong></span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingClub(selectedClub)}
                      className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-800 border border-blue-300 hover:bg-blue-100 rounded cursor-pointer"
                    >
                      <Edit className="w-4 h-4" />
                      <span>{isFr ? 'Modifier' : 'تعديل النادي'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        exportRowsToExcel(
                          clubMembers.map((s, idx) => ({
                            [isFr ? 'N°' : 'ر.ت']: idx + 1,
                            [isFr ? 'Code Massar' : 'رقم مسار']: s.massarCode,
                            [isFr ? 'Nom et Prénom' : 'النسب والاسم']: `${s.lastName} ${s.firstName}`,
                            [isFr ? 'Classe' : 'القسم']: s.className,
                            [isFr ? 'Tél Tuteur' : 'هاتف ولي الأمر']: s.guardianPhone,
                          })),
                          isFr ? 'Adherents_Club' : 'منخرطو_النادي',
                          `${selectedClub.name}.xlsx`
                        )
                      }
                      className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>{isFr ? 'Exporter adhérents Excel' : 'تصدير المنخرطين Excel'}</span>
                    </button>
                  </div>
                </div>

                {/* Tabs */}
                <div className="no-print flex items-center gap-2 border-b pb-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('members')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                      activeTab === 'members'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>{isFr ? `Liste des adhérents (${clubMembers.length})` : `لائحة المنخرطين (${clubMembers.length})`}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('activities')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded border cursor-pointer ${
                      activeTab === 'activities'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-300'
                    }`}
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>{isFr ? `Programme des activités (${selectedClub.activities.length})` : `برنامج الأنشطة (${selectedClub.activities.length})`}</span>
                  </button>
                </div>

                {activeTab === 'members' ? (
                  <div className="space-y-4">
                    {/* Registered Members Table */}
                    <div className="border border-slate-200 rounded overflow-hidden">
                      <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
                        <thead className="bg-slate-100 border-b">
                          <tr>
                            <th className="p-2">{isFr ? 'N°' : 'ر.ت'}</th>
                            <th className="p-2">{isFr ? 'Code Massar' : 'رقم مسار'}</th>
                            <th className="p-2">{isFr ? 'Nom complet' : 'الاسم الكامل'}</th>
                            <th className="p-2">{isFr ? 'Classe' : 'القسم'}</th>
                            <th className="p-2 no-print">{isFr ? 'Retirer' : 'إزالة'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {clubMembers.map((s, idx) => (
                            <tr key={s.id} className="border-b hover:bg-slate-50">
                              <td className="p-2 tabular-nums">{idx + 1}</td>
                              <td className="p-2 font-mono tabular-nums">{s.massarCode}</td>
                              <td className="p-2 font-bold">
                                {s.lastName} {s.firstName}
                              </td>
                              <td className="p-2">{s.className}</td>
                              <td className="p-2 no-print">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMember(s.id)}
                                  className="p-1 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                                  title={isFr ? 'Retirer du club' : 'إزالة من النادي'}
                                >
                                  <UserMinus className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                          {clubMembers.length === 0 && (
                            <tr>
                              <td colSpan={5} className="p-5 text-center text-slate-500">
                                {isFr ? 'Aucun adhérent inscrit dans ce club pour le moment. Ajoutez des élèves ci-dessous.' : 'لا يوجد منخرطون مسجلون في هذا النادي بعد. أضف تلاميذ من الأسفل.'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Add Students to Club */}
                    <div className="no-print bg-slate-50 border border-slate-300 rounded p-3 space-y-2.5">
                      <div className="text-xs font-bold text-slate-700">
                        {isFr ? `Ajouter de nouveaux élèves à ${selectedClub.name}:` : `إضافة تلاميذ جدد إلى ${selectedClub.name}:`}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={studentQuery}
                          onChange={(e) => setStudentQuery(e.target.value)}
                          placeholder={isFr ? 'Rechercher par nom ou code Massar...' : 'ابحث بالاسم أو رقم مسار...'}
                          className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                        />
                        <select
                          value={classFilter}
                          onChange={(e) => setClassFilter(e.target.value)}
                          className="px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                        >
                          {classes.map((c) => (
                            <option key={c} value={c}>
                              {c === 'الكل' ? (isFr ? 'Toutes les classes' : 'جميع الأقسام') : c}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 bg-white border border-slate-200 rounded">
                        {candidateStudents.map((s) => (
                          <div
                            key={s.id}
                            className="flex items-center justify-between px-3 py-1.5 text-xs hover:bg-sky-50"
                          >
                            <div>
                              <span className="font-bold">
                                {s.lastName} {s.firstName}
                              </span>{' '}
                              <span className="text-slate-500">({s.className})</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleAddMember(s.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold bg-blue-700 text-white rounded hover:bg-blue-800 cursor-pointer"
                            >
                              <UserPlus className="w-3.5 h-3.5" />
                              <span>{isFr ? 'Ajouter' : 'إضافة'}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Add Activity Form */}
                    <form
                      onSubmit={handleAddActivity}
                      className="no-print grid grid-cols-1 sm:grid-cols-4 gap-2 bg-slate-50 p-3 border border-slate-300 rounded"
                    >
                      <input
                        type="text"
                        required
                        value={actTitle}
                        onChange={(e) => setActTitle(e.target.value)}
                        placeholder={isFr ? "Titre de l'activité ou atelier..." : "عنوان النشاط أو الورشة..."}
                        className="sm:col-span-2 px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                      <input
                        type="date"
                        value={actDate}
                        onChange={(e) => setActDate(e.target.value)}
                        className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white tabular-nums"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                      >
                        {isFr ? 'Ajouter une activité' : 'إضافة نشاط'}
                      </button>
                      <input
                        type="text"
                        value={actAudience}
                        onChange={(e) => setActAudience(e.target.value)}
                        placeholder={isFr ? 'Public cible (ex: Tous niveaux)' : 'الفئة المستهدفة'}
                        className="sm:col-span-4 px-3 py-1.5 text-xs border border-slate-300 rounded bg-white"
                      />
                    </form>

                    <div className="border border-slate-200 rounded overflow-hidden">
                      <table className={`w-full text-xs sm:text-sm ${isFr ? 'text-left' : 'text-right'}`}>
                        <thead className="bg-slate-100 border-b">
                          <tr>
                            <th className="p-2.5">{isFr ? 'Activité' : 'النشاط'}</th>
                            <th className="p-2.5">{isFr ? 'Date' : 'التاريخ'}</th>
                            <th className="p-2.5">{isFr ? 'Public cible' : 'الفئة المستهدفة'}</th>
                            <th className="p-2.5">{isFr ? 'Statut' : 'الحالة'}</th>
                            <th className="p-2.5 no-print">{isFr ? 'Action' : 'إجراء'}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedClub.activities.map((act) => (
                            <tr key={act.id} className="border-b hover:bg-slate-50">
                              <td className="p-2.5 font-bold">{act.title}</td>
                              <td className="p-2.5 tabular-nums">{act.date}</td>
                              <td className="p-2.5 text-slate-600">{act.targetAudience}</td>
                              <td className="p-2.5">
                                <span
                                  className={`font-bold ${
                                    act.status === 'منجز' ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {act.status === 'منجز' ? (isFr ? 'Réalisé' : 'منجز') : (isFr ? 'Programmé' : 'مبرمج')}
                                </span>
                              </td>
                              <td className="p-2.5 no-print">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleActivityStatus(act.id)}
                                    className="p-1.5 bg-emerald-50 text-emerald-700 rounded border border-emerald-300 hover:bg-emerald-100 cursor-pointer"
                                    title={isFr ? 'Changer statut (Réalisé / Programmé)' : 'تغيير الحالة (منجز / مبرمج)'}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingActivity(act)}
                                    className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                                    title={isFr ? "Modifier l'activité" : "تعديل النشاط"}
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (window.confirm(isFr ? 'Voulez-vous vraiment supprimer cette activité ?' : 'هل أنت متأكد من حذف هذا النشاط؟')) {
                                        handleDeleteActivity(act.id);
                                      }
                                    }}
                                    className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                                    title={isFr ? "Supprimer l'activité" : "حذف النشاط"}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                          {selectedClub.activities.length === 0 && (
                            <tr>
                              <td colSpan={5} className="p-5 text-center text-slate-500">
                                {isFr ? 'Aucune activité enregistrée pour ce club حالياً.' : 'لا توجد أنشطة مسجلة لهذا النادي حالياً.'}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="py-12 text-center text-slate-500">
                {isFr ? 'Créez un nouveau club ou sélectionnez un club dans la liste.' : 'قم بإحداث نادٍ جديد أو اختر نادياً من القائمة.'}
              </div>
            )}
          </div>
        </div>

        {/* Edit Club Modal */}
        {editingClub && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-base text-slate-900">
                  {isFr ? 'Modifier le club éducatif' : 'تعديل بيانات النادي التربوي'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingClub(null)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Nom du club' : 'اسم النادي'}</label>
                  <input
                    type="text"
                    value={editingClub.name}
                    onChange={(e) => setEditingClub({ ...editingClub, name: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded font-semibold text-sm"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Domaine' : 'مجال النادي'}</label>
                  <select
                    value={editingClub.field}
                    onChange={(e) => setEditingClub({ ...editingClub, field: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded bg-white font-semibold"
                  >
                    <option value="البيئة والصحة">{isFr ? 'Environnement & Santé' : 'البيئة والصحة'}</option>
                    <option value="الثقافة والفنون">{isFr ? 'Culture & Arts' : 'الثقافة والفنون'}</option>
                    <option value="المواطنة والسلوك المدني">{isFr ? 'Citoyenneté & Civisme' : 'المواطنة والسلوك المدني'}</option>
                    <option value="العلوم والتكنولوجيا">{isFr ? 'Sciences & Technologies' : 'العلوم والتكنولوجيا'}</option>
                    <option value="الرياضة والتربية البدنية">{isFr ? 'Sport & Éducation physique' : 'الرياضة والتربية البدنية'}</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? "Nom de l'animateur(trice)" : 'اسم الأستاذ(ة) المؤطر(ة)'}</label>
                  <input
                    type="text"
                    value={editingClub.coordinator}
                    onChange={(e) => setEditingClub({ ...editingClub, coordinator: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Horaires' : 'توقيت الاشتغال'}</label>
                    <input
                      type="text"
                      value={editingClub.meetingSchedule}
                      onChange={(e) => setEditingClub({ ...editingClub, meetingSchedule: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Salle / Espace' : 'القاعة / الفضاء'}</label>
                    <input
                      type="text"
                      value={editingClub.room}
                      onChange={(e) => setEditingClub({ ...editingClub, room: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingClub(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (editingClub.name.trim()) {
                      onUpdateClub(editingClub);
                      setEditingClub(null);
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

        {/* Edit Activity Modal */}
        {editingActivity && selectedClub && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="bg-white rounded-lg shadow-xl border border-slate-300 w-full max-w-md p-5 space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-extrabold text-base text-slate-900">
                  {isFr ? "Modifier l'activité du club" : 'تعديل نشاط النادي'}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingActivity(null)}
                  className="p-1 hover:bg-slate-100 rounded text-slate-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? "Titre de l'activité" : 'عنوان النشاط'}</label>
                  <input
                    type="text"
                    value={editingActivity.title}
                    onChange={(e) => setEditingActivity({ ...editingActivity, title: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded font-semibold text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Date' : 'التاريخ'}</label>
                    <input
                      type="date"
                      value={editingActivity.date}
                      onChange={(e) => setEditingActivity({ ...editingActivity, date: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Statut' : 'الحالة'}</label>
                    <select
                      value={editingActivity.status}
                      onChange={(e) => setEditingActivity({ ...editingActivity, status: e.target.value as ClubActivity['status'] })}
                      className="w-full px-3 py-2 border border-slate-300 rounded bg-white font-semibold"
                    >
                      <option value="مبرمج">{isFr ? 'Programmé' : 'مبرمج'}</option>
                      <option value="منجز">{isFr ? 'Réalisé' : 'منجز'}</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">{isFr ? 'Public cible' : 'الفئة المستهدفة'}</label>
                  <input
                    type="text"
                    value={editingActivity.targetAudience}
                    onChange={(e) => setEditingActivity({ ...editingActivity, targetAudience: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t">
                <button
                  type="button"
                  onClick={() => setEditingActivity(null)}
                  className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded cursor-pointer"
                >
                  {isFr ? 'Annuler' : 'إلغاء'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (editingActivity.title.trim()) {
                      onUpdateClub({
                        ...selectedClub,
                        activities: selectedClub.activities.map((a) => (a.id === editingActivity.id ? editingActivity : a)),
                      });
                      setEditingActivity(null);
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
