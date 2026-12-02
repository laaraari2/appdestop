import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderKanban,
  Plus,
  Printer,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  SchoolInfo,
  SchoolProjectActivity,
  SchoolProjectAxis,
  SchoolProjectData,
  SchoolProjectFundingSource,
} from '../../types/school';
import { exportRowsToExcel } from '../../utils/excelUtils';
import { downloadPrintableDocument, printDocument } from '../../utils/printUtils';
import { useLanguage } from '../../i18n/LanguageContext';
import { ModuleModal } from '../ModuleModal';

interface SchoolProjectModalProps {
  project: SchoolProjectData;
  schoolInfo: SchoolInfo;
  onUpdateProject: (updated: SchoolProjectData) => void;
  onResetOfficialProject: () => void;
  onNotify?: (text: string, variant?: 'success' | 'info') => void;
  onClose: () => void;
}

const DEFAULT_PROJECT_AXES: SchoolProjectAxis[] = [
  'التميز الأكاديمي واللغات والتفوق في الامتحانات',
  'الحياة المدرسية، الابتكار، والأنشطة الموازية',
  'التتبع الفردي للمتعلم والتواصل الرقمي مع الأسر',
  'الحكامة الخاصة، التكوين المستمر، والسلامة والنقل',
];

const FUNDING_SOURCES: SchoolProjectFundingSource[] = [
  'ميزانية المؤسسة (التمويل الذاتي)',
  'شراكات خارجية / مؤسسات داعمة',
  'مساهمات الأنشطة الموازية / الآباء',
  'بدون تكلفة',
];

export const SchoolProjectModule: React.FC<SchoolProjectModalProps> = ({
  project,
  schoolInfo,
  onUpdateProject,
  onResetOfficialProject,
  onNotify,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const isFr = language === 'fr';
  const isPrivate = (schoolInfo.institutionType ?? 'خصوصي') !== 'عمومي';
  const [activeTab, setActiveTab] = useState<'actions' | 'overview' | 'report'>('actions');
  const [axisFilter, setAxisFilter] = useState<'الكل' | string>('الكل');
  const [statusFilter, setStatusFilter] = useState<'الكل' | SchoolProjectActivity['status']>('الكل');
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Dynamic Axes Management
  const currentAxes = useMemo(() => {
    if (project.axes && Array.isArray(project.axes) && project.axes.length > 0) {
      return project.axes;
    }
    return DEFAULT_PROJECT_AXES;
  }, [project.axes]);

  const [showAxesManager, setShowAxesManager] = useState(false);
  const [newAxisInput, setNewAxisInput] = useState('');
  const [editingAxisIndex, setEditingAxisIndex] = useState<number | null>(null);
  const [editingAxisValue, setEditingAxisValue] = useState('');

  // New Activity Form
  const [newAxis, setNewAxis] = useState<SchoolProjectAxis>(DEFAULT_PROJECT_AXES[0]);
  const [newTitle, setNewTitle] = useState('');
  const [newObjective, setNewObjective] = useState('');
  const [newResponsible, setNewResponsible] = useState('المدير التربوي + الحراسة العامة');
  const [newTimeline, setNewTimeline] = useState('الأسدوس الثاني 2027');
  const [newBudget, setNewBudget] = useState(5000);
  const [newFunding, setNewFunding] = useState<SchoolProjectFundingSource>(
    'ميزانية المؤسسة (التمويل الذاتي)'
  );
  const [newIndicator, setNewIndicator] = useState('');

  // Editing Activity State
  const [editingActivity, setEditingActivity] = useState<SchoolProjectActivity | null>(null);

  // Overview Editing State
  const [editingOverview, setEditingOverview] = useState(false);
  const [overviewDraft, setOverviewDraft] = useState({
    title: project.title,
    period: project.period,
    vision: project.vision,
    diagnosisSummary: project.diagnosisSummary,
    committeeMembers: project.committeeMembers,
    qualityIndicators: project.qualityIndicators ?? '',
    targetsText: project.priorityTargets.join('\n'),
  });

  const reportDocRef = useRef<HTMLDivElement>(null);

  const stats = useMemo(() => {
    const total = project.activities.length;
    const completed = project.activities.filter((a) => a.status === 'منجز').length;
    const inProgress = project.activities.filter((a) => a.status === 'في طور الإنجاز').length;
    const totalBudget = project.activities.reduce((acc, a) => acc + (Number(a.budget) || 0), 0);
    const avgProgress =
      total === 0
        ? 0
        : Math.round(project.activities.reduce((acc, a) => acc + a.progress, 0) / total);
    return { total, completed, inProgress, totalBudget, avgProgress };
  }, [project.activities]);

  const filteredActivities = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return project.activities
      .filter((a) => (axisFilter === 'الكل' ? true : a.axis === axisFilter))
      .filter((a) => (statusFilter === 'الكل' ? true : a.status === statusFilter))
      .filter((a) => {
        if (!q) return true;
        return (
          a.title.toLowerCase().includes(q) ||
          a.objective.toLowerCase().includes(q) ||
          a.responsible.toLowerCase().includes(q) ||
          a.indicator.toLowerCase().includes(q)
        );
      });
  }, [project.activities, axisFilter, statusFilter, searchTerm]);

  const budgetByFunding = useMemo(() => {
    const map = new Map<string, number>();
    project.activities.forEach((a) => {
      map.set(a.fundingSource, (map.get(a.fundingSource) ?? 0) + (Number(a.budget) || 0));
    });
    return Array.from(map.entries());
  }, [project.activities]);

  const handleAddActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created: SchoolProjectActivity = {
      id: `PEI-${Date.now()}`,
      axis: newAxis,
      title: newTitle.trim(),
      objective: newObjective.trim() || 'تحسين مؤشرات الأداء التربوي بالمؤسسة',
      responsible: newResponsible.trim() || 'فريق قيادة المشروع',
      timeline: newTimeline.trim() || '2026/2027',
      budget: Math.max(0, Number(newBudget) || 0),
      fundingSource: newFunding,
      indicator: newIndicator.trim() || 'تقرير التتبع المنجز',
      progress: 0,
      status: 'مبرمج',
    };
    onUpdateProject({
      ...project,
      activities: [created, ...project.activities],
    });
    setNewTitle('');
    setNewObjective('');
    setNewIndicator('');
    setShowAddForm(false);
    onNotify?.(`تمت إضافة العملية "${created.title}" إلى خطة عمل مشروع المؤسسة`, 'success');
  };

  const handleUpdateActivity = (updatedItem: SchoolProjectActivity) => {
    onUpdateProject({
      ...project,
      activities: project.activities.map((a) => (a.id === updatedItem.id ? updatedItem : a)),
    });
  };

  const handleDeleteActivity = (id: string) => {
    onUpdateProject({
      ...project,
      activities: project.activities.filter((a) => a.id !== id),
    });
    onNotify?.('تم حذف العملية من خطة عمل المشروع', 'info');
  };

  const handleSaveOverview = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProject({
      ...project,
      title: overviewDraft.title.trim() || project.title,
      period: overviewDraft.period.trim() || project.period,
      vision: overviewDraft.vision.trim() || project.vision,
      diagnosisSummary: overviewDraft.diagnosisSummary.trim() || project.diagnosisSummary,
      committeeMembers: overviewDraft.committeeMembers.trim() || project.committeeMembers,
      qualityIndicators: overviewDraft.qualityIndicators.trim(),
      priorityTargets: overviewDraft.targetsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setEditingOverview(false);
    onNotify?.('تم حفظ البطاقة التقنية والتشخيص لمشروع المؤسسة بنجاح', 'success');
  };

  const handleRenameAxis = (oldName: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed || trimmed === oldName) {
      setEditingAxisIndex(null);
      return;
    }
    const updatedAxes = currentAxes.map((ax) => (ax === oldName ? trimmed : ax));
    const updatedActivities = project.activities.map((a) =>
      a.axis === oldName ? { ...a, axis: trimmed } : a
    );
    onUpdateProject({
      ...project,
      axes: updatedAxes,
      activities: updatedActivities,
    });
    setEditingAxisIndex(null);
    onNotify?.(`تم تعديل اسم المحور إلى "${trimmed}" وتحديث العمليات المرتبطة به بنجاح`, 'success');
  };

  const handleAddAxis = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (currentAxes.includes(trimmed)) {
      onNotify?.('هذا المحور موجود بالفعل ضمن القائمة', 'info');
      return;
    }
    const updatedAxes = [...currentAxes, trimmed];
    onUpdateProject({
      ...project,
      axes: updatedAxes,
    });
    setNewAxisInput('');
    onNotify?.(`تمت إضافة المحور الجديد "${trimmed}" بنجاح`, 'success');
  };

  const handleDeleteAxis = (axisToDelete: string) => {
    if (currentAxes.length <= 1) {
      onNotify?.('يجب الإبقاء على محور واحد على الأقل في المشروع', 'info');
      return;
    }
    const count = project.activities.filter((a) => a.axis === axisToDelete).length;
    const remainingAxes = currentAxes.filter((ax) => ax !== axisToDelete);
    const fallbackAxis = remainingAxes[0];

    const updatedActivities = project.activities.map((a) =>
      a.axis === axisToDelete ? { ...a, axis: fallbackAxis } : a
    );

    onUpdateProject({
      ...project,
      axes: remainingAxes,
      activities: updatedActivities,
    });
    onNotify?.(
      count > 0
        ? `تم حذف المحور وتحويل ${count} عملية إلى المحور "${fallbackAxis}"`
        : 'تم حذف المحور بنجاح',
      'info'
    );
  };

  const handleResetAxes = () => {
    onUpdateProject({
      ...project,
      axes: DEFAULT_PROJECT_AXES,
    });
    onNotify?.('تمت استعادة المحاور الأربعة الرسمية لمشروع المؤسسة', 'info');
  };

  return (
    <ModuleModal
      title={
        language === 'fr'
          ? "Projet d'Établissement Intégré (PEI)"
          : isPrivate
          ? 'مشروع المؤسسة الخصوصية المندمج (PEI)'
          : 'مشروع المؤسسة المندمج (PEI)'
      }
      subtitle={`${
        language === 'fr'
          ? `Feuille de route stratégique — ${schoolInfo.institution} (${project.period})`
          : isPrivate
          ? `التعليم المدرسي الخصوصي (القانون 06.00) — ${schoolInfo.institution} (${project.period})`
          : `منهجية DEPART وخريطة الطريق — ${schoolInfo.institution} (${project.period})`
      }`}
      onClose={onClose}
      onPrint={() =>
        printDocument({
          element: activeTab === 'report' ? reportDocRef.current : undefined,
          title: `مشروع_المؤسسة_${schoolInfo.institution}`,
        })
      }
    >
      <div className="space-y-4">
        {/* Top KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Total actions programmées' : 'مجموع العمليات المبرمجة'}</div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums">{stats.total}</div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Taux de réalisation global' : 'نسبة الإنجاز العام'}</div>
            <div className="text-xl font-extrabold text-blue-800 tabular-nums">
              {stats.avgProgress}%
            </div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Réalisées / En cours' : 'عمليات منجزة / قيد التنفيذ'}</div>
            <div className="text-xl font-extrabold text-emerald-700 tabular-nums">
              {stats.completed} / {stats.inProgress}
            </div>
          </div>
          <div className="bg-white border border-slate-300 p-3 rounded">
            <div className="text-[11px] text-slate-500">{isFr ? 'Budget alloué (DH)' : 'الميزانية المرصودة (درهم)'}</div>
            <div className="text-xl font-extrabold text-amber-800 tabular-nums">
              {stats.totalBudget.toLocaleString('fr-MA')} {isFr ? 'DH' : 'د.م'}
            </div>
          </div>
        </div>

        {/* Navigation Tabs & Actions */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 border border-slate-300 rounded">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('actions')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded border cursor-pointer ${
                activeTab === 'actions'
                  ? 'bg-[#a4463f] text-white border-[#7e2822]'
                  : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              <span>{isFr ? "Plan d'action & Opérations" : 'خطة العمل والعمليات'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setOverviewDraft({
                  title: project.title,
                  period: project.period,
                  vision: project.vision,
                  diagnosisSummary: project.diagnosisSummary,
                  committeeMembers: project.committeeMembers,
                  qualityIndicators: project.qualityIndicators ?? '',
                  targetsText: project.priorityTargets.join('\n'),
                });
                setActiveTab('overview');
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded border cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#a4463f] text-white border-[#7e2822]'
                  : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <FolderKanban className="w-4 h-4" />
              <span>{isFr ? 'Fiche technique & Diagnostic' : 'البطاقة التقنية والتشخيص'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-bold rounded border cursor-pointer ${
                activeTab === 'report'
                  ? 'bg-[#a4463f] text-white border-[#7e2822]'
                  : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
              }`}
            >
              <Printer className="w-4 h-4" />
              <span>{isFr ? 'Rapport synthétique pour impression' : 'التقرير التركيبي للطباعة'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetOfficialProject();
                onNotify?.('تمت استعادة النموذج المرجعي لمشروع المؤسسة المندمج', 'info');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-400 rounded cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isFr ? 'Rétablir le modèle de référence' : 'استعادة النموذج المرجعي'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  project.activities.map((a, idx) => ({
                    'ر.ت': idx + 1,
                    'المحور': a.axis,
                    'العملية / الإجراء': a.title,
                    'الهدف الإجرائي': a.objective,
                    'المسؤول': a.responsible,
                    'الجدولة الزمنية': a.timeline,
                    'التكلفة (درهم)': a.budget,
                    'مصدر التمويل': a.fundingSource,
                    'مؤشر الإنجاز': a.indicator,
                    'نسبة التقدم (%)': a.progress,
                    'الوضعية': a.status,
                  })),
                  'مشروع_المؤسسة',
                  'خطة_عمل_مشروع_المؤسسة.xlsx'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isFr ? 'Exporter Excel' : 'تصدير Excel'}</span>
            </button>
          </div>
        </div>

        {/* TAB 1: خطة العمل والعمليات */}
        {activeTab === 'actions' && (
          <div className="space-y-3.5">
            <div className="no-print flex flex-wrap items-center justify-between gap-2 bg-white p-3 border border-slate-300 rounded">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showAddForm ? (isFr ? 'Masquer formulaire' : 'إخفاء النموذج') : (isFr ? 'Ajouter une action' : 'إضافة عملية جديدة')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAxesManager(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded cursor-pointer"
                  title={isFr ? 'Gérer et personnaliser les axes du projet' : 'تعديل وإدارة محاور المشروع'}
                >
                  <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                  <span>{isFr ? `Axes (${currentAxes.length})` : `إدارة المحاور (${currentAxes.length})`}</span>
                </button>

                <select
                  value={axisFilter}
                  onChange={(e) => setAxisFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded bg-white max-w-[240px]"
                >
                  <option value="الكل">{isFr ? 'Tous les axes' : 'جميع المحاور'}</option>
                  {currentAxes.map((ax) => (
                    <option key={ax} value={ax}>
                      {ax}
                    </option>
                  ))}
                </select>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'الكل' | SchoolProjectActivity['status'])
                  }
                  className="px-2.5 py-1.5 text-xs font-bold border border-slate-300 rounded bg-white"
                >
                  <option value="الكل">{isFr ? 'Tous les statuts' : 'كل الوضعيات'}</option>
                  <option value="مبرمج">{isFr ? 'Programmé' : 'مبرمج'}</option>
                  <option value="في طور الإنجاز">{isFr ? 'En cours' : 'في طور الإنجاز'}</option>
                  <option value="منجز">{isFr ? 'Réalisé' : 'منجز'}</option>
                </select>
              </div>

              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isFr ? 'Recherche par action, responsable...' : 'بحث في العمليات، المسؤولين، أو المؤشرات...'}
                className="px-3 py-1.5 text-xs border border-slate-300 rounded w-full sm:w-60"
              />
            </div>

            {showAddForm && (
              <form
                onSubmit={handleAddActivity}
                className="no-print bg-amber-50 border border-amber-300 rounded p-4 space-y-3"
              >
                <div className="text-xs font-extrabold text-amber-950 border-b border-amber-200 pb-1.5 flex items-center justify-between">
                  <span>{isFr ? 'Programmer une nouvelle opération pour le projet :' : 'برمجة عملية جديدة ضمن مشروع المؤسسة:'}</span>
                  <button
                    type="button"
                    onClick={() => setShowAxesManager(true)}
                    className="text-blue-800 hover:underline text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>{isFr ? 'Gérer les axes' : 'تعديل أو إضافة محاور'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <select
                    value={newAxis}
                    onChange={(e) => setNewAxis(e.target.value as SchoolProjectAxis)}
                    className="sm:col-span-2 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white font-bold"
                  >
                    {currentAxes.map((ax) => (
                      <option key={ax} value={ax}>
                        {ax}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newTimeline}
                    onChange={(e) => setNewTimeline(e.target.value)}
                    placeholder={isFr ? 'Calendrier / Échéance...' : 'الجدولة الزمنية...'}
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={isFr ? "Intitulé de l'action / activité..." : 'عنوان العملية أو النشاط...'}
                    className="sm:col-span-2 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={newResponsible}
                    onChange={(e) => setNewResponsible(e.target.value)}
                    placeholder={isFr ? 'Responsable d\'exécution...' : 'المسؤول عن التنفيذ...'}
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={newObjective}
                    onChange={(e) => setNewObjective(e.target.value)}
                    placeholder={isFr ? 'Objectif opérationnel...' : 'الهدف الإجرائي...'}
                    className="sm:col-span-2 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="text"
                    value={newIndicator}
                    onChange={(e) => setNewIndicator(e.target.value)}
                    placeholder={isFr ? 'Indicateur de suivi / Résultat attendu...' : 'مؤشر التتبع والنتيجة المنتظرة...'}
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                  />
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={newBudget}
                    onChange={(e) => setNewBudget(Number(e.target.value))}
                    placeholder={isFr ? 'Coût en DH' : 'التكلفة بالدرهم'}
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white tabular-nums"
                  />
                  <select
                    value={newFunding}
                    onChange={(e) =>
                      setNewFunding(e.target.value as SchoolProjectFundingSource)
                    }
                    className="px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                  >
                    {FUNDING_SOURCES.map((src) => (
                      <option key={src} value={src}>
                        {src}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs sm:text-sm font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                  >
                    {isFr ? 'Ajouter au plan' : 'إضافة للخطة'}
                  </button>
                </div>
              </form>
            )}

            <div className="bg-white border border-slate-300 rounded overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-right">
                  <thead className="bg-slate-100 border-b border-slate-300">
                    <tr>
                      <th className="p-2.5">{isFr ? 'Opération & Axe' : 'العملية والمحور'}</th>
                      <th className="p-2.5">{isFr ? 'Responsable & Calendrier' : 'المسؤول والجدولة'}</th>
                      <th className="p-2.5">{isFr ? 'Budget & Financement' : 'الميزانية والتمويل'}</th>
                      <th className="p-2.5">{isFr ? 'Indicateur de suivi' : 'مؤشر التتبع'}</th>
                      <th className="p-2.5">{isFr ? 'Progression' : 'نسبة التقدم'}</th>
                      <th className="p-2.5">{isFr ? 'Statut' : 'الوضعية'}</th>
                      <th className="p-2.5 no-print">{isFr ? 'Actions' : 'إجراءات'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredActivities.map((a) => (
                      <tr key={a.id} className="border-b border-slate-200 hover:bg-slate-50 align-top">
                        <td className="p-2.5 max-w-[260px]">
                          <div className="font-bold text-slate-900">{a.title}</div>
                          <div className="text-[11px] font-semibold text-blue-800 mt-0.5">
                            {a.axis}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{a.objective}</div>
                        </td>
                        <td className="p-2.5 text-xs">
                          <div className="font-semibold text-slate-800">{a.responsible}</div>
                          <div className="text-slate-500 mt-0.5">{a.timeline}</div>
                        </td>
                        <td className="p-2.5 text-xs whitespace-nowrap">
                          <div className="font-bold tabular-nums text-slate-900">
                            {a.budget > 0 ? `${a.budget.toLocaleString('fr-MA')} ${isFr ? 'DH' : 'د.م'}` : (isFr ? 'Sans coût' : 'بدون تكلفة')}
                          </div>
                          <div className="text-[11px] text-slate-500">{a.fundingSource}</div>
                        </td>
                        <td className="p-2.5 text-xs text-slate-700 max-w-[190px]">
                          {a.indicator}
                        </td>
                        <td className="p-2.5 min-w-[125px]">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={a.progress}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                handleUpdateActivity({
                                  ...a,
                                  progress: val,
                                  status:
                                    val === 100
                                      ? 'منجز'
                                      : val > 0
                                      ? 'في طور الإنجاز'
                                      : 'مبرمج',
                                });
                              }}
                              className="w-16 cursor-pointer no-print"
                            />
                            <span className="font-bold text-xs tabular-nums text-blue-900">
                              {a.progress}%
                            </span>
                          </div>
                        </td>
                        <td className="p-2.5 whitespace-nowrap">
                          <select
                            value={a.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as SchoolProjectActivity['status'];
                              handleUpdateActivity({
                                ...a,
                                status: nextStatus,
                                progress:
                                  nextStatus === 'منجز'
                                    ? 100
                                    : nextStatus === 'مبرمج'
                                    ? 0
                                    : Math.max(25, a.progress),
                              });
                            }}
                            className={`px-2 py-1 text-xs font-bold border rounded bg-white ${
                              a.status === 'منجز'
                                ? 'text-emerald-700 border-emerald-300'
                                : a.status === 'في طور الإنجاز'
                                ? 'text-amber-700 border-amber-300'
                                : 'text-slate-700 border-slate-300'
                            }`}
                          >
                            <option value="مبرمج">{isFr ? 'Programmé' : 'مبرمج'}</option>
                            <option value="في طور الإنجاز">{isFr ? 'En cours' : 'في طور الإنجاز'}</option>
                            <option value="منجز">{isFr ? 'Réalisé' : 'منجز'}</option>
                          </select>
                        </td>
                        <td className="p-2.5 no-print whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingActivity({ ...a })}
                              className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                              title={isFr ? "Modifier l'action" : "تعديل العملية"}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteActivity(a.id)}
                              className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                              title={isFr ? "Supprimer l'action" : "حذف العملية"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {filteredActivities.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          {isFr ? 'Aucune opération correspondant aux critères.' : 'لا توجد عمليات مطابقة للتصفية المختارة.'}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Modal de Modification d'une Action */}
            {editingActivity && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
                <div className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-2xl w-full p-4 sm:p-5 space-y-4 max-h-[92vh] overflow-y-auto">
                  <div className="flex items-center justify-between border-b pb-2.5">
                    <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <Edit3 className="w-4 h-4 text-blue-700" />
                      <span>{isFr ? "Modifier l'opération du projet" : 'تعديل عملية / نشاط ضمن مشروع المؤسسة'}</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => setEditingActivity(null)}
                      className="text-slate-400 hover:text-slate-700 text-xl font-bold p-1 cursor-pointer leading-none"
                    >
                      ×
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleUpdateActivity(editingActivity);
                      setEditingActivity(null);
                      onNotify?.('تم حفظ تعديلات العملية بنجاح', 'success');
                    }}
                    className="space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Axe du projet' : 'المحور الاستراتيجي للمشروع'}
                        </label>
                        <select
                          value={editingActivity.axis}
                          onChange={(e) =>
                            setEditingActivity({ ...editingActivity, axis: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white font-bold"
                        >
                          {currentAxes.map((ax) => (
                            <option key={ax} value={ax}>
                              {ax}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Calendrier / Échéance' : 'الجدولة الزمنية'}
                        </label>
                        <input
                          type="text"
                          value={editingActivity.timeline}
                          onChange={(e) =>
                            setEditingActivity({ ...editingActivity, timeline: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? "Intitulé de l'action / activité" : 'عنوان العملية أو النشاط'}
                        </label>
                        <input
                          type="text"
                          required
                          value={editingActivity.title}
                          onChange={(e) =>
                            setEditingActivity({ ...editingActivity, title: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white font-bold"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? "Responsable d'exécution" : 'المسؤول عن التنفيذ'}
                        </label>
                        <input
                          type="text"
                          value={editingActivity.responsible}
                          onChange={(e) =>
                            setEditingActivity({ ...editingActivity, responsible: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Objectif opérationnel' : 'الهدف الإجرائي'}
                        </label>
                        <input
                          type="text"
                          value={editingActivity.objective}
                          onChange={(e) =>
                            setEditingActivity({ ...editingActivity, objective: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Coût en DH' : 'التكلفة التقديرية (درهم)'}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={100}
                          value={editingActivity.budget}
                          onChange={(e) =>
                            setEditingActivity({
                              ...editingActivity,
                              budget: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white tabular-nums font-bold"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Indicateur de suivi / Résultat attendu' : 'مؤشر التتبع والنتيجة المنتظرة'}
                        </label>
                        <input
                          type="text"
                          value={editingActivity.indicator}
                          onChange={(e) =>
                            setEditingActivity({ ...editingActivity, indicator: e.target.value })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Source de financement' : 'مصدر التمويل'}
                        </label>
                        <select
                          value={editingActivity.fundingSource}
                          onChange={(e) =>
                            setEditingActivity({
                              ...editingActivity,
                              fundingSource: e.target.value as SchoolProjectFundingSource,
                            })
                          }
                          className="w-full px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                        >
                          {FUNDING_SOURCES.map((src) => (
                            <option key={src} value={src}>
                              {src}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Statut actuel' : 'الوضعية الحالية'}
                        </label>
                        <select
                          value={editingActivity.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as SchoolProjectActivity['status'];
                            setEditingActivity({
                              ...editingActivity,
                              status: nextStatus,
                              progress:
                                nextStatus === 'منجز'
                                  ? 100
                                  : nextStatus === 'مبرمج'
                                  ? 0
                                  : Math.max(25, editingActivity.progress),
                            });
                          }}
                          className="w-full px-3 py-2 text-xs sm:text-sm font-bold border border-slate-300 rounded bg-white"
                        >
                          <option value="مبرمج">{isFr ? 'Programmé' : 'مبرمج'}</option>
                          <option value="في طور الإنجاز">{isFr ? 'En cours' : 'في طور الإنجاز'}</option>
                          <option value="منجز">{isFr ? 'Réalisé' : 'منجز'}</option>
                        </select>
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          {isFr ? 'Taux d’avancement' : 'نسبة الإنجاز'}:{' '}
                          <span className="text-blue-900 font-extrabold">{editingActivity.progress}%</span>
                        </label>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={5}
                          value={editingActivity.progress}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setEditingActivity({
                              ...editingActivity,
                              progress: val,
                              status:
                                val === 100
                                  ? 'منجز'
                                  : val > 0
                                  ? 'في طور الإنجاز'
                                  : 'مبرمج',
                            });
                          }}
                          className="w-full cursor-pointer"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-3 border-t">
                      <button
                        type="button"
                        onClick={() => setEditingActivity(null)}
                        className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
                      >
                        {isFr ? 'Annuler' : 'إلغاء'}
                      </button>
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isFr ? 'Enregistrer les modifications' : 'حفظ التعديلات'}</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Modal de Gestion et Personnalisation des Axes */}
            {showAxesManager && (
              <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
                <div className="bg-white rounded-lg shadow-2xl border border-slate-300 max-w-xl w-full p-4 sm:p-5 space-y-4 max-h-[92vh] overflow-y-auto">
                  <div className="flex items-center justify-between border-b pb-2.5">
                    <h4 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                      <SlidersHorizontal className="w-4 h-4 text-blue-700" />
                      <span>{isFr ? 'Gestion & Personnalisation des axes' : 'إدارة وتخصيص محاور مشروع المؤسسة'}</span>
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAxesManager(false);
                        setEditingAxisIndex(null);
                      }}
                      className="text-slate-400 hover:text-slate-700 text-xl font-bold p-1 cursor-pointer leading-none"
                    >
                      ×
                    </button>
                  </div>

                  <p className="text-xs text-slate-600 leading-5">
                    {isFr
                      ? 'Vous pouvez modifier l’intitulé des axes existants, en ajouter de nouveaux ou en supprimer. Toute modification d’un axe met à jour automatiquement toutes les opérations qui y sont rattachées.'
                      : 'يمكنك تعديل أسماء المحاور الحالية، إضافة محاور جديدة، أو حذف أي محور. عند تعديل أي محور يتم تلقائياً تحديث جميع العمليات والأنشطة المرتبطة به.'}
                  </p>

                  {/* List of Axes */}
                  <div className="space-y-2">
                    {currentAxes.map((ax, idx) => {
                      const count = project.activities.filter((a) => a.axis === ax).length;
                      const isEditing = editingAxisIndex === idx;

                      return (
                        <div
                          key={idx}
                          className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded text-xs"
                        >
                          {isEditing ? (
                            <div className="flex items-center gap-2 flex-1">
                              <span className="font-bold text-slate-500 shrink-0">#{idx + 1}</span>
                              <input
                                type="text"
                                value={editingAxisValue}
                                onChange={(e) => setEditingAxisValue(e.target.value)}
                                className="flex-1 px-2.5 py-1 text-xs border border-blue-400 rounded bg-white font-bold"
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleRenameAxis(ax, editingAxisValue);
                                  } else if (e.key === 'Escape') {
                                    setEditingAxisIndex(null);
                                  }
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => handleRenameAxis(ax, editingAxisValue)}
                                className="p-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
                                title={isFr ? 'Valider' : 'تأكيد الحفظ'}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingAxisIndex(null)}
                                className="p-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded cursor-pointer"
                                title={isFr ? 'Annuler' : 'إلغاء'}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                <span className="font-extrabold text-blue-900 bg-blue-100 px-1.5 py-0.5 rounded text-[11px] shrink-0">
                                  #{idx + 1}
                                </span>
                                <span className="font-bold text-slate-800 leading-snug break-words">{ax}</span>
                                <span className="text-[10px] text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200 shrink-0 whitespace-nowrap">
                                  {count} {isFr ? 'actions' : 'عمليات'}
                                </span>
                              </div>

                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingAxisIndex(idx);
                                    setEditingAxisValue(ax);
                                  }}
                                  className="p-1.5 bg-blue-50 text-blue-700 rounded border border-blue-200 hover:bg-blue-100 cursor-pointer"
                                  title={isFr ? "Modifier l'axe" : 'تعديل اسم المحور'}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAxis(ax)}
                                  className="p-1.5 bg-red-50 text-red-700 rounded border border-red-200 hover:bg-red-100 cursor-pointer"
                                  title={isFr ? "Supprimer l'axe" : 'حذف المحور'}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Add New Axis Form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleAddAxis(newAxisInput);
                    }}
                    className="flex items-center gap-2 pt-2 border-t"
                  >
                    <input
                      type="text"
                      value={newAxisInput}
                      onChange={(e) => setNewAxisInput(e.target.value)}
                      placeholder={isFr ? 'Nom du nouvel axe...' : 'اسم المحور الجديد المراد إضافته...'}
                      className="flex-1 px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded bg-white"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isFr ? 'Ajouter axe' : 'إضافة محور'}</span>
                    </button>
                  </form>

                  {/* Footer with Reset */}
                  <div className="flex items-center justify-between pt-3 border-t text-xs">
                    <button
                      type="button"
                      onClick={handleResetAxes}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isFr ? 'Rétablir les 4 axes officiels' : 'استعادة المحاور الأربعة الرسمية'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowAxesManager(false);
                        setEditingAxisIndex(null);
                      }}
                      className="px-4 py-1.5 text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded cursor-pointer"
                    >
                      {isFr ? 'Fermer' : 'إغلاق'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: البطاقة التقنية والتشخيص */}
        {activeTab === 'overview' && (
          <div className="bg-white border border-slate-300 rounded p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5">
              <div>
                <h3 className="font-extrabold text-base text-slate-900">
                  البطاقة التقنية والتشخيص التشاركي لمشروع المؤسسة
                </h3>
                <p className="text-xs text-slate-500">
                  الرؤية الاستراتيجية، خلاصة التشخيص، الأولويات، ولجنة قيادة المشروع
                </p>
              </div>
              {!editingOverview && (
                <button
                  type="button"
                  onClick={() => setEditingOverview(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 rounded cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>تعديل البطاقة التقنية</span>
                </button>
              )}
            </div>

            {editingOverview ? (
              <form onSubmit={handleSaveOverview} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="sm:col-span-2 block text-xs font-bold text-slate-700">
                    عنوان مشروع المؤسسة المندمج
                    <input
                      type="text"
                      required
                      value={overviewDraft.title}
                      onChange={(e) => setOverviewDraft((p) => ({ ...p, title: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                    />
                  </label>
                  <label className="block text-xs font-bold text-slate-700">
                    المدة الزمنية (الدورة)
                    <input
                      type="text"
                      required
                      value={overviewDraft.period}
                      onChange={(e) => setOverviewDraft((p) => ({ ...p, period: e.target.value }))}
                      className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded tabular-nums"
                    />
                  </label>
                </div>

                <label className="block text-xs font-bold text-slate-700">
                  الرؤية الاستراتيجية للمؤسسة
                  <textarea
                    rows={2}
                    value={overviewDraft.vision}
                    onChange={(e) => setOverviewDraft((p) => ({ ...p, vision: e.target.value }))}
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  خلاصة التشخيص التشاركي (نقاط القوة والتحديات)
                  <textarea
                    rows={3}
                    value={overviewDraft.diagnosisSummary}
                    onChange={(e) =>
                      setOverviewDraft((p) => ({ ...p, diagnosisSummary: e.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  الأولويات الاستراتيجية (أولوية في كل سطر)
                  <textarea
                    rows={4}
                    value={overviewDraft.targetsText}
                    onChange={(e) =>
                      setOverviewDraft((p) => ({ ...p, targetsText: e.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  أعضاء لجنة قيادة وتنفيذ المشروع
                  <input
                    type="text"
                    value={overviewDraft.committeeMembers}
                    onChange={(e) =>
                      setOverviewDraft((p) => ({ ...p, committeeMembers: e.target.value }))
                    }
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </label>

                <label className="block text-xs font-bold text-slate-700">
                  مؤشرات جودة الخدمات ورضا الأسر والاعتمادات
                  <input
                    type="text"
                    value={overviewDraft.qualityIndicators}
                    onChange={(e) =>
                      setOverviewDraft((p) => ({ ...p, qualityIndicators: e.target.value }))
                    }
                    placeholder="مثال: رضا الأسر (≥ 92%) · النجاح الإشهادي (100%)..."
                    className="mt-1 w-full px-3 py-2 text-sm border border-slate-300 rounded"
                  />
                </label>

                <div className="flex justify-end gap-2 pt-2 border-t">
                  <button
                    type="button"
                    onClick={() => setEditingOverview(false)}
                    className="px-4 py-2 text-xs font-bold bg-slate-100 hover:bg-slate-200 rounded cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>حفظ التعديلات</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="p-3.5 bg-amber-50 border border-amber-300 rounded">
                  <div className="text-xs font-bold text-amber-900">عنوان المشروع ({project.period}):</div>
                  <div className="font-extrabold text-base text-slate-900 mt-0.5">{project.title}</div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                    <div className="font-extrabold text-xs text-blue-900">الرؤية الاستراتيجية:</div>
                    <p className="text-xs sm:text-sm leading-6 text-slate-700">{project.vision}</p>
                  </div>

                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1.5">
                    <div className="font-extrabold text-xs text-blue-900">التشخيص التشاركي:</div>
                    <p className="text-xs sm:text-sm leading-6 text-slate-700">
                      {project.diagnosisSummary}
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-2">
                  <div className="font-extrabold text-xs text-blue-900">الأولويات الاستراتيجية:</div>
                  <ul className="space-y-1.5">
                    {project.priorityTargets.map((target, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                        <span>{target}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-3.5 bg-slate-50 border border-slate-200 rounded space-y-1">
                    <div className="font-extrabold text-xs text-blue-900">لجنة القيادة والتتبع:</div>
                    <div className="text-xs sm:text-sm text-slate-700">{project.committeeMembers}</div>
                  </div>
                  {project.qualityIndicators && (
                    <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded space-y-1">
                      <div className="font-extrabold text-xs text-emerald-900">
                        مؤشرات الجودة ورضا الأسر:
                      </div>
                      <div className="text-xs sm:text-sm text-emerald-950 font-semibold">
                        {project.qualityIndicators}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: التقرير التركيبي للطباعة */}
        {activeTab === 'report' && (
          <div className="space-y-3">
            <div className="no-print flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setOverviewDraft({
                    title: project.title,
                    period: project.period,
                    vision: project.vision,
                    diagnosisSummary: project.diagnosisSummary,
                    committeeMembers: project.committeeMembers,
                    qualityIndicators: project.qualityIndicators ?? '',
                    targetsText: project.priorityTargets.join('\n'),
                  });
                  setEditingOverview(true);
                  setActiveTab('overview');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-blue-700 hover:bg-blue-800 text-white rounded cursor-pointer"
              >
                <Edit3 className="w-4 h-4" />
                <span>{isFr ? 'Modifier les données' : 'تعديل معطيات التقرير'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  printDocument({
                    element: reportDocRef.current,
                    title: `مشروع_المؤسسة_${schoolInfo.institution}`,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 border border-slate-900 rounded cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة البطاقة التركيبية</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  downloadPrintableDocument(
                    reportDocRef.current,
                    `مشروع_المؤسسة_${schoolInfo.institution}`
                  );
                  onNotify?.('تم تنزيل التقرير التركيبي جاهزاً للطباعة أو الحفظ كـ PDF', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تنزيل للطباعة / PDF</span>
              </button>
            </div>

            <div
              ref={reportDocRef}
              className="bg-white border-2 border-slate-800 rounded p-6 space-y-5"
            >
              <div className="flex justify-between text-xs font-bold border-b-2 border-slate-800 pb-3">
                <div>
                  <div>المملكة المغربية</div>
                  <div>وزارة التربية الوطنية والتعليم الأولي والرياضة</div>
                  <div>{schoolInfo.academy}</div>
                  <div>{schoolInfo.directorate}</div>
                  <div>
                    {schoolInfo.institution}
                    {isPrivate ? ' (التعليم المدرسي الخصوصي)' : ''}
                  </div>
                  {isPrivate && schoolInfo.authorizationNumber && (
                    <div className="text-[11px] text-slate-600">{schoolInfo.authorizationNumber}</div>
                  )}
                </div>
                <div className="text-left">
                  <div>مشروع المؤسسة المندمج (PEI)</div>
                  <div>الفترة: {project.period}</div>
                  <div>الموسم الدراسي: {schoolInfo.academicYear}</div>
                  {isPrivate && schoolInfo.founderName && (
                    <div className="text-[11px] text-slate-600">
                      المؤسس: {schoolInfo.founderName}
                    </div>
                  )}
                </div>
              </div>

              <div className="text-center py-2.5 bg-slate-100 border border-slate-400 rounded">
                <div className="font-extrabold text-base sm:text-lg text-slate-900">
                  {project.title}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  نسبة التقدم العام: {stats.avgProgress}% · الميزانية المرصودة:{' '}
                  {stats.totalBudget.toLocaleString('fr-MA')} درهم
                </div>
              </div>

              <div className="text-xs sm:text-sm space-y-2 leading-6">
                <div>
                  <strong>الرؤية الاستراتيجية:</strong> {project.vision}
                </div>
                <div>
                  <strong>خلاصة التشخيص:</strong> {project.diagnosisSummary}
                </div>
                <div>
                  <strong>لجنة القيادة والتتبع:</strong> {project.committeeMembers}
                </div>
                {project.qualityIndicators && (
                  <div>
                    <strong>مؤشرات الجودة ورضا الأسر:</strong> {project.qualityIndicators}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-extrabold text-xs sm:text-sm mb-2">
                  توزيع الميزانية التقديرية حسب مصادر التمويل:
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {budgetByFunding.map(([source, amount]) => (
                    <div key={source} className="p-2 border border-slate-300 rounded bg-slate-50">
                      <div className="text-slate-600">{source}</div>
                      <div className="font-extrabold tabular-nums text-slate-900">
                        {amount.toLocaleString('fr-MA')} د.م
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="p-2 border border-slate-400">ر.ت</th>
                    <th className="p-2 border border-slate-400">المحور والعملية</th>
                    <th className="p-2 border border-slate-400">المسؤول</th>
                    <th className="p-2 border border-slate-400">الجدولة</th>
                    <th className="p-2 border border-slate-400">التكلفة</th>
                    <th className="p-2 border border-slate-400">الإنجاز</th>
                  </tr>
                </thead>
                <tbody>
                  {project.activities.map((a, idx) => (
                    <tr key={a.id}>
                      <td className="p-2 border border-slate-300 tabular-nums">{idx + 1}</td>
                      <td className="p-2 border border-slate-300">
                        <div className="font-bold">{a.title}</div>
                        <div className="text-[10px] text-slate-500">{a.axis}</div>
                      </td>
                      <td className="p-2 border border-slate-300">{a.responsible}</td>
                      <td className="p-2 border border-slate-300">{a.timeline}</td>
                      <td className="p-2 border border-slate-300 tabular-nums">
                        {a.budget > 0 ? `${a.budget.toLocaleString('fr-MA')} د.م` : '—'}
                      </td>
                      <td className="p-2 border border-slate-300 tabular-nums font-bold">
                        {a.progress}% ({a.status})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="pt-6 flex justify-between text-xs font-bold border-t border-slate-300">
                {isPrivate ? (
                  <>
                    <span>
                      توقيع المدير التربوي {schoolInfo.directorName ? `(${schoolInfo.directorName})` : ''}
                    </span>
                    <span>
                      تأشيرة وتوقيع المؤسس / الإدارة العامة{' '}
                      {schoolInfo.founderName ? `(${schoolInfo.founderName})` : ''}
                    </span>
                  </>
                ) : (
                  <>
                    <span>توقيع منسق لجنة القيادة</span>
                    <span>خاتم وتوقيع مدير المؤسسة (رئيس مجلس التدبير)</span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </ModuleModal>
  );
};
