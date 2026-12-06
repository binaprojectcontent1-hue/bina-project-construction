import React, { useState } from 'react';
import {
  Calendar,
  ExternalLink,
  Copy,
  Check,
  MessageSquare,
  Send,
  Link2,
  User,
  ChevronRight,
  ChevronLeft,
  FileVideo,
  Folder,
} from 'lucide-react';
import { ContentItem, Profile } from '../types';
import {
  PIPELINE_STAGES,
  canAddContentAndVisitDate,
  canEditRawFootageUrl,
  canEditEditedVideoUrl,
  canTransitionStage,
  generateWhatsAppDirectLink,
  normalizeHttpsUrl,
} from '../utils/pipelineRules';

interface ContentCardProps {
  content: ContentItem;
  projectName: string;
  currentUser: Profile;
  allProfiles: Profile[];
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
  onShowProjectName?: boolean;
  onNavigateToProject?: (projectId: string) => void;
}

export const ContentCard: React.FC<ContentCardProps> = ({
  content,
  projectName,
  currentUser,
  allProfiles,
  onUpdateContent,
  onOpenFeedbackDrawer,
  onShowProjectName = false,
  onNavigateToProject,
}) => {
  const [editingRaw, setEditingRaw] = useState(false);
  const [rawUrlDraft, setRawUrlDraft] = useState(content.rawFootageUrl || '');
  const [editingEditUrl, setEditingEditUrl] = useState(false);
  const [editUrlDraft, setEditUrlDraft] = useState(content.editedVideoUrl || '');
  const [copiedKey, setCopiedKey] = useState<'raw' | 'edit' | 'wa' | null>(null);
  const [updatingStage, setUpdatingStage] = useState(false);

  const stageObj =
    PIPELINE_STAGES.find((s) => s.stage === content.pipelineStage) || PIPELINE_STAGES[0];

  const canChangeVisitDate = canAddContentAndVisitDate(currentUser.role);
  const canChangeRawUrl = canEditRawFootageUrl(currentUser.role);
  const canChangeEditUrl = canEditEditedVideoUrl(currentUser.role);

  const feedbacks = content.feedbacks || [];
  const totalFeedbacks = feedbacks.length;
  const resolvedFeedbacks = feedbacks.filter((f) => f.isResolved).length;
  const unresolvedFeedbacks = totalFeedbacks - resolvedFeedbacks;

  const managerProfile = allProfiles.find((p) => p.role === 'Manager');
  const waData = generateWhatsAppDirectLink({
    pipelineStage: content.pipelineStage,
    projectName,
    contentTitle: content.title,
    contentType: content.contentType,
    visitDate: content.visitDate,
    rawFootageUrl: content.rawFootageUrl,
    editedVideoUrl: content.editedVideoUrl,
    unresolvedRevisionCount: unresolvedFeedbacks,
    editorName: content.editor?.fullName,
    editorWhatsapp: content.editor?.whatsappNumber,
    managerName: managerProfile?.fullName,
    managerWhatsapp: managerProfile?.whatsappNumber,
  });

  const handleCopy = async (url: string, key: 'raw' | 'edit' | 'wa') => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleSaveRawUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeHttpsUrl(rawUrlDraft);
    const shouldAutoAdvance =
      content.pipelineStage === 1 &&
      Boolean(normalized) &&
      canTransitionStage(currentUser.role, 1, 2);

    await onUpdateContent(content.id, {
      rawFootageUrl: normalized,
      ...(shouldAutoAdvance ? { pipelineStage: 2 } : {}),
    });
    setRawUrlDraft(normalized);
    setEditingRaw(false);
  };

  const handleSaveEditUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = normalizeHttpsUrl(editUrlDraft);
    const shouldAutoAdvance =
      content.pipelineStage === 2 &&
      Boolean(normalized) &&
      canTransitionStage(currentUser.role, 2, 3);

    await onUpdateContent(content.id, {
      editedVideoUrl: normalized,
      ...(shouldAutoAdvance ? { pipelineStage: 3 } : {}),
    });
    setEditUrlDraft(normalized);
    setEditingEditUrl(false);
  };

  const handleStageSelect = async (targetStage: number) => {
    if (
      targetStage === content.pipelineStage ||
      !canTransitionStage(currentUser.role, content.pipelineStage, targetStage)
    ) {
      return;
    }
    setUpdatingStage(true);
    try {
      await onUpdateContent(content.id, { pipelineStage: targetStage });
    } finally {
      setUpdatingStage(false);
    }
  };

  const getStageColorToken = (stage: number) => {
    if (stage === 1) return { badge: 'bg-stone-100 text-stone-700 border-stone-200', fill: 'bg-stone-700' };
    if (stage === 2) return { badge: 'bg-sky-50 text-sky-700 border-sky-200', fill: 'bg-sky-600' };
    if (stage === 3 || stage === 4) return { badge: 'bg-amber-50 text-amber-800 border-amber-200', fill: 'bg-amber-600' };
    return { badge: 'bg-teal-50 text-teal-800 border-teal-200', fill: 'bg-teal-600' };
  };

  const currentColors = getStageColorToken(content.pipelineStage);

  return (
    <article className="bg-white rounded-2xl border border-stone-200/90 shadow-card hover:shadow-card-hover transition-all p-4 sm:p-5 flex flex-col justify-between">
      <div>
        {/* Top Header: Content Format Badge + Current Stage Pill */}
        <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-stone-100">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
              {content.contentType}
            </span>
            {onShowProjectName && (
              <button
                type="button"
                onClick={() => onNavigateToProject && onNavigateToProject(content.projectId)}
                className="text-[11px] font-medium text-stone-500 hover:text-[#C2410C] cursor-pointer truncate max-w-[140px]"
              >
                {projectName}
              </button>
            )}
          </div>

          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${currentColors.badge}`}>
            S{content.pipelineStage}: {stageObj.shortLabel}
          </span>
        </div>

        {/* Content Item Title */}
        <h3 className="text-[15px] sm:text-[16px] font-bold text-stone-900 tracking-tight leading-snug mb-3">
          {content.title}
        </h3>

        {/* Interactive 6-Step Visual Stepper */}
        <div className="mb-3.5 bg-stone-50/70 p-2.5 rounded-xl border border-stone-200/70">
          <div className="flex items-center justify-between text-[11px] font-medium text-stone-500 mb-1.5 tabular-nums">
            <span className="font-mono text-[10px] uppercase tracking-wider">Tahap {content.pipelineStage} dari 6</span>
            <span className="font-semibold text-stone-800">{stageObj.label}</span>
          </div>

          {/* Stepper bar with individual stage blocks */}
          <div
            className="grid grid-cols-6 gap-1"
            role="group"
            aria-label={`Tahapan Pipeline Konten: Stage ${content.pipelineStage} dari 6`}
          >
            {PIPELINE_STAGES.map((s) => {
              const isAllowed = canTransitionStage(
                currentUser.role,
                content.pipelineStage,
                s.stage
              );
              const isCurrent = s.stage === content.pipelineStage;
              const isPast = s.stage < content.pipelineStage;

              return (
                <button
                  key={s.stage}
                  type="button"
                  disabled={!isAllowed || updatingStage}
                  onClick={() => handleStageSelect(s.stage)}
                  title={`Stage ${s.stage}: ${s.label}${isAllowed ? ' (Klik untuk ubah)' : ''}`}
                  aria-label={`Stage ${s.stage}: ${s.label}`}
                  className={`h-2 rounded-full transition-all ${
                    isCurrent
                      ? currentColors.fill + ' ring-2 ring-stone-300'
                      : isPast
                      ? 'bg-stone-300'
                      : 'bg-stone-200/80'
                  } ${isAllowed ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                />
              );
            })}
          </div>
        </div>

        {/* Structured Spec Box: Visit Date & PICs */}
        <div className="bg-stone-50/90 rounded-xl p-3 mb-3.5 space-y-2 text-[12px] font-medium text-stone-600 border border-stone-200/60">
          <div className="flex items-center justify-between gap-2 tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-stone-600">
              <Calendar className="w-3.5 h-3.5 text-[#C2410C] shrink-0" strokeWidth={2} />
              <label htmlFor={`visit-date-${content.id}`}>Jadwal Kunjungan</label>
            </span>
            {canChangeVisitDate ? (
              <input
                id={`visit-date-${content.id}`}
                type="date"
                value={content.visitDate}
                onChange={(e) => {
                  if (e.target.value) {
                    onUpdateContent(content.id, { visitDate: e.target.value });
                  }
                }}
                className="bg-white border border-stone-200 px-2 py-0.5 rounded-lg text-[12px] font-mono font-semibold text-stone-900 focus:outline-none focus:ring-1 focus:ring-[#C2410C] cursor-pointer"
              />
            ) : (
              <span className="text-stone-900 font-mono font-semibold">{content.visitDate}</span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-200/80 text-[11px]">
            <span className="inline-flex items-center gap-1 truncate text-stone-500">
              <User className="w-3 h-3 text-stone-400 shrink-0" strokeWidth={2} />
              <span className="truncate">
                Video: <strong className="font-semibold text-stone-800">{content.videographer?.fullName || '-'}</strong>
              </span>
            </span>
            <span className="truncate text-right text-stone-500">
              Editor: <strong className="font-semibold text-stone-800">{content.editor?.fullName || '-'}</strong>
            </span>
          </div>
        </div>

        {/* Two Spec Link Blocks: Raw Footage & Hasil Edit */}
        <div className="space-y-2 mb-3.5">
          {/* Block 1: Folder Raw Footage */}
          <div className="bg-stone-50/70 border border-stone-200/70 rounded-xl p-2.5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-medium text-stone-600 flex items-center gap-1">
                <Folder className="w-3.5 h-3.5 text-stone-500" />
                <span>Raw Footage (Google Drive)</span>
              </span>
              {canChangeRawUrl && !editingRaw && (
                <button
                  type="button"
                  onClick={() => {
                    setRawUrlDraft(content.rawFootageUrl || '');
                    setEditingRaw(true);
                  }}
                  className="text-[11px] font-semibold text-[#C2410C] hover:underline cursor-pointer"
                >
                  {content.rawFootageUrl ? 'Ubah Link' : '+ Tautkan Raw'}
                </button>
              )}
            </div>

            {editingRaw ? (
              <form onSubmit={handleSaveRawUrl} className="space-y-1.5 mt-1">
                <input
                  type="text"
                  aria-label="Tautan Folder Raw Footage"
                  value={rawUrlDraft}
                  onChange={(e) => setRawUrlDraft(e.target.value)}
                  placeholder="drive.google.com/drive/folders/..."
                  className="w-full min-h-[36px] px-3 py-1 rounded-lg bg-white border border-stone-200 text-[12px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingRaw(false)}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-stone-200 text-stone-600 text-[11px] font-medium cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            ) : content.rawFootageUrl ? (
              <div className="flex items-center gap-1.5">
                <a
                  href={content.rawFootageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-0 min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-800 text-[11px] font-mono flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="truncate">{content.rawFootageUrl}</span>
                  <ExternalLink className="w-3 h-3 text-stone-400 shrink-0" strokeWidth={2} />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(content.rawFootageUrl, 'raw')}
                  aria-label={`Salin tautan Raw Footage ${content.title}`}
                  title="Salin URL Raw Footage"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'raw' ? (
                    <Check className="w-3.5 h-3.5 text-teal-600" strokeWidth={2} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-stone-400 py-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  Belum ada tautan raw footage
                </span>
              </div>
            )}
          </div>

          {/* Block 2: File Hasil Edit */}
          <div className="bg-stone-50/70 border border-stone-200/70 rounded-xl p-2.5">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-medium text-stone-600 flex items-center gap-1">
                <FileVideo className="w-3.5 h-3.5 text-stone-500" />
                <span>Video Hasil Edit (Pratinjau)</span>
              </span>
              {canChangeEditUrl && !editingEditUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setEditUrlDraft(content.editedVideoUrl || '');
                    setEditingEditUrl(true);
                  }}
                  className="text-[11px] font-semibold text-[#C2410C] hover:underline cursor-pointer"
                >
                  {content.editedVideoUrl ? 'Ubah Link' : '+ Tautkan Edit'}
                </button>
              )}
            </div>

            {editingEditUrl ? (
              <form onSubmit={handleSaveEditUrl} className="space-y-1.5 mt-1">
                <input
                  type="text"
                  aria-label="Tautan File Hasil Edit"
                  value={editUrlDraft}
                  onChange={(e) => setEditUrlDraft(e.target.value)}
                  placeholder="drive.google.com/file/d/..."
                  className="w-full min-h-[36px] px-3 py-1 rounded-lg bg-white border border-stone-200 text-[12px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingEditUrl(false)}
                    className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-stone-200 text-stone-600 text-[11px] font-medium cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[34px] px-3.5 py-1 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            ) : content.editedVideoUrl ? (
              <div className="flex items-center gap-1.5">
                <a
                  href={content.editedVideoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-w-0 min-h-[34px] px-2.5 py-1 rounded-lg bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-800 text-[11px] font-mono flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="truncate">{content.editedVideoUrl}</span>
                  <ExternalLink className="w-3 h-3 text-stone-400 shrink-0" strokeWidth={2} />
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(content.editedVideoUrl, 'edit')}
                  aria-label={`Salin tautan Hasil Edit ${content.title}`}
                  title="Salin URL Hasil Edit"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-600 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === 'edit' ? (
                    <Check className="w-3.5 h-3.5 text-teal-600" strokeWidth={2} />
                  ) : (
                    <Copy className="w-3.5 h-3.5" strokeWidth={1.8} />
                  )}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 text-[11px] text-stone-400 py-0.5">
                <span className="inline-flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                  Belum ada tautan video edit
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Interactive Controls Footer */}
      <div className="space-y-2 pt-2 border-t border-stone-100">
        {/* Quick Stage Step Control */}
        <div className="flex items-center justify-between gap-1.5 bg-stone-50 border border-stone-200/70 p-1.5 rounded-xl">
          <button
            type="button"
            disabled={
              updatingStage ||
              !canTransitionStage(
                currentUser.role,
                content.pipelineStage,
                content.pipelineStage - 1
              )
            }
            onClick={() => handleStageSelect(content.pipelineStage - 1)}
            aria-label={`Mundurkan stage ${content.title}`}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-white border border-stone-200 text-stone-600 disabled:opacity-40 disabled:cursor-not-allowed hover:text-stone-900 text-[11px] font-medium inline-flex items-center gap-1 shadow-xs cursor-pointer shrink-0 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Prev</span>
          </button>

          <div className="flex-1 min-w-0 text-center px-1">
            <label htmlFor={`stage-select-${content.id}`} className="sr-only">
              Pilih Tahapan Pipeline
            </label>
            <select
              id={`stage-select-${content.id}`}
              aria-label={`Pilih Stage untuk ${content.title}`}
              value={content.pipelineStage}
              disabled={updatingStage}
              onChange={(e) => handleStageSelect(Number(e.target.value))}
              className="w-full text-center bg-transparent text-[12px] font-semibold text-stone-800 focus:outline-none cursor-pointer truncate"
            >
              {PIPELINE_STAGES.map((st) => {
                const isAllowed = canTransitionStage(
                  currentUser.role,
                  content.pipelineStage,
                  st.stage
                );
                return (
                  <option key={st.stage} value={st.stage} disabled={!isAllowed}>
                    Stage {st.stage}: {st.label}
                  </option>
                );
              })}
            </select>
          </div>

          <button
            type="button"
            disabled={
              updatingStage ||
              !canTransitionStage(
                currentUser.role,
                content.pipelineStage,
                content.pipelineStage + 1
              )
            }
            onClick={() => handleStageSelect(content.pipelineStage + 1)}
            aria-label={`Majukan stage ${content.title}`}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white disabled:bg-white disabled:text-stone-400 disabled:border-stone-200 disabled:opacity-50 disabled:cursor-not-allowed text-[11px] font-semibold inline-flex items-center gap-1 shadow-xs cursor-pointer shrink-0 transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" strokeWidth={2} />
          </button>
        </div>

        {/* 2-Column Action Buttons: Asistensi & Revisi + WhatsApp Direct */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onOpenFeedbackDrawer(content)}
            className={`min-h-[38px] px-2 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums border ${
              unresolvedFeedbacks > 0
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'bg-stone-50 border-stone-200/90 text-stone-700 hover:bg-stone-100'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span className="truncate">
              Catatan ({resolvedFeedbacks}/{totalFeedbacks})
            </span>
          </button>

          <a
            href={waData.waUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => handleCopy(waData.messageText, 'wa')}
            className="min-h-[38px] px-2 sm:px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-[11px] sm:text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs"
          >
            <Send className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
            <span className="truncate">{waData.buttonLabel}</span>
          </a>
        </div>
      </div>
    </article>
  );
};
