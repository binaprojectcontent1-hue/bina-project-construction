import React, { useState } from 'react';
import {
  Plus,
  MapPin,
  Film,
  X,
  AlertCircle,
  LayoutGrid,
  List,
  Building,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  ArrowRight,
  Folder,
  FileVideo,
} from 'lucide-react';
import { ContentItem, Profile, Project } from '../types';
import {
  CONTENT_TYPES,
  ContentType,
  PIPELINE_STAGES,
  calculateProjectMetrics,
  canAddContentAndVisitDate,
  normalizeHttpsUrl,
} from '../utils/pipelineRules';
import { ContentCard } from './ContentCard';

interface ProjectDetailViewProps {
  project: Project;
  contents: ContentItem[];
  currentUser: Profile;
  allProfiles: Profile[];
  onBack: () => void;
  onCreateContent: (data: {
    projectId: string;
    title: string;
    contentType: ContentType;
    visitDate: string;
    pipelineStage: number;
    rawFootageUrl: string;
    videographerId: string | null;
    editorId: string | null;
  }) => Promise<void>;
  onUpdateContent: (
    contentId: string,
    updates: Partial<{
      visitDate: string;
      pipelineStage: number;
      rawFootageUrl: string;
      editedVideoUrl: string;
      videographerId: string | null;
      editorId: string | null;
    }>
  ) => Promise<void>;
  onOpenFeedbackDrawer: (content: ContentItem) => void;
  isWideMode?: boolean;
}

export const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({
  project,
  contents,
  currentUser,
  allProfiles,
  onCreateContent,
  onUpdateContent,
  onOpenFeedbackDrawer,
  isWideMode = true,
}) => {
  const [selectedContentType, setSelectedContentType] = useState<'Semua' | ContentType>('Semua');
  const [selectedStage, setSelectedStage] = useState<number | 'ALL'>('ALL');
  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const videographers = allProfiles.filter((p) => p.role === 'Videographer');
  const editors = allProfiles.filter((p) => p.role === 'Editor');

  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<ContentType>('Reels');
  const [newVisitDate, setNewVisitDate] = useState('2026-11-15');
  const [newRawUrl, setNewRawUrl] = useState('');
  const [newVideographerId, setNewVideographerId] = useState(
    videographers[0]?.id || ''
  );
  const [newEditorId, setNewEditorId] = useState(editors[0]?.id || '');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const canAddContent = canAddContentAndVisitDate(currentUser.role);
  const metrics = calculateProjectMetrics(contents);

  const filteredContents = contents.filter((item) => {
    const matchType =
      selectedContentType === 'Semua' || item.contentType === selectedContentType;
    const matchStage =
      selectedStage === 'ALL' || item.pipelineStage === selectedStage;
    return matchType && matchStage;
  });

  const handleOpenAddModal = () => {
    setNewTitle('');
    setNewType('Reels');
    setNewVisitDate('2026-11-15');
    setNewRawUrl('');
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!newTitle.trim() || !newVisitDate) {
      setFormError('Judul konten dan tanggal kunjungan wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      const normalizedRaw = normalizeHttpsUrl(newRawUrl);
      await onCreateContent({
        projectId: project.id,
        title: newTitle.trim(),
        contentType: newType,
        visitDate: newVisitDate,
        pipelineStage: normalizedRaw ? 2 : 1,
        rawFootageUrl: normalizedRaw,
        videographerId: newVideographerId || null,
        editorId: newEditorId || null,
      });
      setIsAddModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Gagal menambahkan item konten.');
    } finally {
      setSaving(false);
    }
  };

  const getStageHeaderColors = (stage: number) => {
    if (stage === 1) return { dot: 'bg-stone-500', badge: 'bg-stone-100 text-stone-700 border-stone-200' };
    if (stage === 2) return { dot: 'bg-sky-600', badge: 'bg-sky-50 text-sky-700 border-sky-200' };
    if (stage === 3 || stage === 4) return { dot: 'bg-amber-600', badge: 'bg-amber-50 text-amber-800 border-amber-200' };
    return { dot: 'bg-teal-600', badge: 'bg-teal-50 text-teal-800 border-teal-200' };
  };

  return (
    <div className="space-y-5">
      {/* Architectural Project Header Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-4 sm:p-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C2410C] via-stone-400 to-teal-600" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-medium text-stone-500 mb-1">
              <MapPin className="w-3.5 h-3.5 text-[#C2410C] shrink-0" strokeWidth={2} />
              <span>{project.location}</span>
              <span>·</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider border ${
                  project.projectStatus === 'Active'
                    ? 'bg-[#FFEDD5]/70 text-[#C2410C] border-[#C2410C]/20'
                    : 'bg-teal-50 text-teal-700 border-teal-200'
                }`}
              >
                {project.projectStatus === 'Active' ? 'Proyek Aktif' : 'Arsip Selesai'}
              </span>
            </div>
            <h1 className="text-[20px] sm:text-[24px] font-bold text-stone-900 tracking-tight leading-tight">
              {project.projectName}
            </h1>
          </div>

          {canAddContent && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] sm:text-[13px] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Tambah Konten Video</span>
            </button>
          )}
        </div>

        {/* 4-Stat Strip & Progress */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 tabular-nums">
          <div className="bg-stone-50 rounded-xl p-2.5 sm:p-3 border border-stone-200/80">
            <span className="block text-[10px] font-mono text-stone-500 uppercase tracking-wider">
              Total Konten
            </span>
            <span className="text-[18px] sm:text-[20px] font-bold text-stone-900">
              {metrics.totalCount}
            </span>
          </div>
          <div className="bg-amber-50/70 rounded-xl p-2.5 sm:p-3 border border-amber-200/80">
            <span className="block text-[10px] font-mono text-amber-800 uppercase tracking-wider">
              Dalam Produksi
            </span>
            <span className="text-[18px] sm:text-[20px] font-bold text-amber-900">
              {metrics.inProgressCount}
            </span>
          </div>
          <div className="bg-teal-50/70 rounded-xl p-2.5 sm:p-3 border border-teal-200/80">
            <span className="block text-[10px] font-mono text-teal-800 uppercase tracking-wider">
              Tayang
            </span>
            <span className="text-[18px] sm:text-[20px] font-bold text-teal-900">
              {metrics.publishedCount}
            </span>
          </div>
          <div className="bg-stone-50 rounded-xl p-2.5 sm:p-3 border border-stone-200/80">
            <span className="block text-[10px] font-mono text-stone-500 uppercase tracking-wider">
              Progres Selesai
            </span>
            <span className="text-[18px] sm:text-[20px] font-bold text-[#C2410C]">
              {metrics.progressPercentage}%
            </span>
          </div>
        </div>
      </div>

      {/* Control Strip: Dual View Toggle + Format Filter Tabs */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-3 sm:p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Dual View Mode Switcher: Board vs List */}
          <div className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200/90 text-stone-600">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`min-h-[34px] px-3.5 py-1 rounded-lg text-[12px] font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'board'
                  ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/70'
                  : 'hover:text-stone-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5 text-[#C2410C]" />
              <span>Board Storyboard</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`min-h-[34px] px-3.5 py-1 rounded-lg text-[12px] font-medium transition-all cursor-pointer flex items-center gap-1.5 ${
                viewMode === 'list'
                  ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/70'
                  : 'hover:text-stone-900'
              }`}
            >
              <List className="w-3.5 h-3.5 text-[#C2410C]" />
              <span>List Presisi</span>
            </button>
          </div>

          {/* Format Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(['Semua', ...CONTENT_TYPES] as const).map((type) => {
              const active = selectedContentType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedContentType(type)}
                  className={`min-h-[32px] px-3 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-stone-900 text-white font-semibold'
                      : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {/* If in List mode: Stage Filter Rail */}
        {viewMode === 'list' && (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setSelectedStage('ALL')}
              className={`min-h-[30px] px-3 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                selectedStage === 'ALL'
                  ? 'bg-[#C2410C] text-white font-semibold'
                  : 'bg-stone-100 text-stone-600 hover:text-stone-900'
              }`}
            >
              Semua Tahap ({contents.length})
            </button>

            {PIPELINE_STAGES.map((st) => {
              const count = contents.filter((c) => c.pipelineStage === st.stage).length;
              const active = selectedStage === st.stage;
              return (
                <button
                  key={st.stage}
                  type="button"
                  onClick={() => setSelectedStage(st.stage)}
                  className={`min-h-[30px] px-3 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#C2410C] text-white font-semibold'
                      : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  S{st.stage}: {st.shortLabel} ({count})
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Main View Presentation: Kanban Board or List */}
      {filteredContents.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-10 text-center">
          <Film className="w-10 h-10 text-stone-400 mx-auto mb-2.5" strokeWidth={1.75} />
          <h2 className="text-[16px] font-semibold text-stone-900 mb-1">
            Belum Ada Item Konten
          </h2>
          <p className="text-[13px] text-stone-500 mb-4 max-w-sm mx-auto">
            Ubah filter atau tambahkan jadwal pengambilan gambar video baru untuk proyek ini.
          </p>
          {canAddContent && (
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] sm:text-[13px] font-semibold inline-flex items-center gap-1.5 cursor-pointer shadow-sm transition-colors"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Tambah Konten Pertama</span>
            </button>
          )}
        </div>
      ) : viewMode === 'board' ? (
        /* Kanban Board View (Storyboard 6 Columns) */
        <div className="overflow-x-auto pb-4 no-scrollbar">
          <div className="flex items-start gap-4 min-w-[1280px]">
            {PIPELINE_STAGES.map((stageDef) => {
              const stageContents = filteredContents.filter(
                (c) => c.pipelineStage === stageDef.stage
              );
              const colors = getStageHeaderColors(stageDef.stage);

              return (
                <div
                  key={stageDef.stage}
                  className="w-[260px] lg:w-[280px] shrink-0 bg-stone-100/70 border border-stone-200/80 rounded-2xl p-3 flex flex-col min-h-[500px]"
                >
                  {/* Column Header */}
                  <div className="flex items-center justify-between gap-2 mb-3 px-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${colors.dot}`} />
                      <h3 className="text-[13px] font-bold text-stone-900">
                        {stageDef.label}
                      </h3>
                    </div>
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-stone-200 text-stone-600">
                      {stageContents.length}
                    </span>
                  </div>

                  {/* Column Content Cards */}
                  <div className="space-y-3 flex-1">
                    {stageContents.length === 0 ? (
                      <div className="h-28 rounded-xl border border-dashed border-stone-200 flex items-center justify-center text-center p-3">
                        <span className="text-[11px] text-stone-400 font-medium">
                          Tidak ada video di stage ini
                        </span>
                      </div>
                    ) : (
                      stageContents.map((item) => {
                        const feedbacks = item.feedbacks || [];
                        const resolvedFeedbacks = feedbacks.filter((f) => f.isResolved).length;
                        const unresolved = feedbacks.length - resolvedFeedbacks;

                        return (
                          <div
                            key={item.id}
                            className="bg-white rounded-xl border border-stone-200/90 shadow-card hover:shadow-card-hover p-3.5 transition-all flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-1 mb-1.5">
                                <span className="font-mono text-[9px] uppercase tracking-wider px-1.5 py-0.2 rounded bg-stone-100 text-stone-600 border border-stone-200">
                                  {item.contentType}
                                </span>
                                <span className="font-mono text-[10px] text-stone-500">
                                  {item.visitDate}
                                </span>
                              </div>

                              <h4 className="text-[13px] font-bold text-stone-900 tracking-tight leading-snug mb-2">
                                {item.title}
                              </h4>

                              {/* Drive link & video indicators */}
                              <div className="space-y-1 mb-3 text-[11px] text-stone-600">
                                <div className="flex items-center justify-between">
                                  <span className="flex items-center gap-1 text-stone-500">
                                    <Folder className="w-3 h-3" /> Raw Drive:
                                  </span>
                                  {item.rawFootageUrl ? (
                                    <a
                                      href={item.rawFootageUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-teal-700 hover:underline flex items-center gap-0.5 font-medium"
                                    >
                                      <span>Tersedia</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  ) : (
                                    <span className="text-stone-400">Kosong</span>
                                  )}
                                </div>

                                <div className="flex items-center justify-between">
                                  <span className="flex items-center gap-1 text-stone-500">
                                    <FileVideo className="w-3 h-3" /> Draft Video:
                                  </span>
                                  {item.editedVideoUrl ? (
                                    <a
                                      href={item.editedVideoUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-teal-700 hover:underline flex items-center gap-0.5 font-medium"
                                    >
                                      <span>Tersedia</span>
                                      <ExternalLink className="w-2.5 h-2.5" />
                                    </a>
                                  ) : (
                                    <span className="text-stone-400">Kosong</span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Card Quick Action in Kanban */}
                            <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() => onOpenFeedbackDrawer(item)}
                                className={`text-[10px] font-semibold px-2 py-1 rounded-lg border flex items-center gap-1 ${
                                  unresolved > 0
                                    ? 'bg-amber-50 text-amber-900 border-amber-300'
                                    : 'bg-stone-50 text-stone-700 border-stone-200'
                                }`}
                              >
                                <MessageSquare className="w-3 h-3" />
                                <span>Revisi ({resolvedFeedbacks}/{feedbacks.length})</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  // Switch to list view and select this stage
                                  setSelectedStage(item.pipelineStage);
                                  setViewMode('list');
                                }}
                                className="text-[10px] font-semibold text-[#C2410C] hover:underline flex items-center gap-0.5"
                              >
                                <span>Kelola</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* List Presisi View (Full Spec Cards with Visual Stepper) */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {filteredContents.map((item) => (
            <ContentCard
              key={item.id}
              content={item}
              projectName={project.projectName}
              currentUser={currentUser}
              allProfiles={allProfiles}
              onUpdateContent={onUpdateContent}
              onOpenFeedbackDrawer={onOpenFeedbackDrawer}
            />
          ))}
        </div>
      )}

      {/* Modal Tambah Konten (Responsive Center on Desktop, Bottom Sheet on Mobile) */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-content-modal-title"
        >
          <div className="w-full max-w-lg bg-white rounded-t-3xl sm:rounded-2xl shadow-float p-5 sm:p-6 border border-stone-200/90 max-h-[90vh] overflow-y-auto">
            <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-stone-100">
              <h2
                id="add-content-modal-title"
                className="text-[16px] sm:text-[18px] font-bold text-stone-900"
              >
                Tambah Konten Video & Jadwal Syuting
              </h2>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                aria-label="Tutup modal tambah konten"
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5">
              <div>
                <label
                  htmlFor="content-title-input"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Judul Konten Video
                </label>
                <input
                  id="content-title-input"
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Contoh: Inspeksi Pengecoran Tangga Melayang & Void"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="content-type-select"
                    className="block text-[12px] font-medium text-stone-700 mb-1"
                  >
                    Format Video
                  </label>
                  <select
                    id="content-type-select"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as ContentType)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  >
                    {CONTENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="content-visit-date"
                    className="block text-[12px] font-medium text-stone-700 mb-1"
                  >
                    Tanggal Kunjungan
                  </label>
                  <input
                    id="content-visit-date"
                    type="date"
                    value={newVisitDate}
                    onChange={(e) => setNewVisitDate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] font-mono text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="content-videographer-select"
                    className="block text-[12px] font-medium text-stone-700 mb-1"
                  >
                    PIC Videographer
                  </label>
                  <select
                    id="content-videographer-select"
                    value={newVideographerId}
                    onChange={(e) => setNewVideographerId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  >
                    {videographers.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="content-editor-select"
                    className="block text-[12px] font-medium text-stone-700 mb-1"
                  >
                    PIC Video Editor
                  </label>
                  <select
                    id="content-editor-select"
                    value={newEditorId}
                    onChange={(e) => setNewEditorId(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  >
                    {editors.map((ed) => (
                      <option key={ed.id} value={ed.id}>
                        {ed.fullName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="content-raw-url"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Tautan Folder Raw Footage Drive (Opsional)
                </label>
                <input
                  id="content-raw-url"
                  type="text"
                  value={newRawUrl}
                  onChange={(e) => setNewRawUrl(e.target.value)}
                  placeholder="drive.google.com/drive/folders/..."
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[13px] font-medium cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold cursor-pointer transition-colors shadow-sm"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Konten'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
