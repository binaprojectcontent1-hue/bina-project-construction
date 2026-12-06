import React, { useState } from 'react';
import {
  X,
  Clock,
  Check,
  Send,
  Trash2,
  MessageSquare,
  ExternalLink,
  AlertCircle,
  Film,
  Building,
} from 'lucide-react';
import { ContentItem, FeedbackItem, Profile } from '../types';
import {
  canResolveFeedback,
  isValidTimestampFormat,
  normalizeTimestamp,
  PIPELINE_STAGES,
} from '../utils/pipelineRules';

interface FeedbackDrawerProps {
  content: ContentItem | null;
  projectName: string;
  currentUser: Profile;
  onClose: () => void;
  onAddFeedback: (
    contentId: string,
    videoTimestamp: string | null,
    commentText: string
  ) => Promise<void>;
  onToggleResolve: (feedbackId: string, isResolved: boolean) => Promise<void>;
  onDeleteFeedback: (feedbackId: string) => Promise<void>;
}

export const FeedbackDrawer: React.FC<FeedbackDrawerProps> = ({
  content,
  projectName,
  currentUser,
  onClose,
  onAddFeedback,
  onToggleResolve,
  onDeleteFeedback,
}) => {
  const [timestampInput, setTimestampInput] = useState('');
  const [commentText, setCommentText] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!content) return null;

  const feedbacks: FeedbackItem[] = content.feedbacks || [];
  const resolvedCount = feedbacks.filter((f) => f.isResolved).length;
  const totalCount = feedbacks.length;
  const userCanResolve = canResolveFeedback(currentUser.role);
  const stageInfo =
    PIPELINE_STAGES.find((s) => s.stage === content.pipelineStage) || PIPELINE_STAGES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!commentText.trim()) {
      setValidationError('Kolom komentar atau instruksi revisi wajib diisi.');
      return;
    }

    if (!isValidTimestampFormat(timestampInput)) {
      setValidationError('Format timestamp harus MM:SS (contoh: 00:14 atau 01:25) atau dikosongkan.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanTs = normalizeTimestamp(timestampInput);
      await onAddFeedback(content.id, cleanTs, commentText.trim());
      setTimestampInput('');
      setCommentText('');
    } catch (err: any) {
      setValidationError(err.message || 'Gagal mengirim catatan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end bg-stone-900/50 backdrop-blur-xs transition-opacity"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
    >
      {/* Backdrop click to close */}
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      {/* Responsive Container: Right Slide-Over on Desktop, Bottom Sheet on Mobile */}
      <div className="relative z-10 w-full sm:w-[480px] lg:w-[520px] max-h-[90vh] sm:max-h-full h-auto sm:h-full bg-white rounded-t-3xl sm:rounded-t-none sm:rounded-l-2xl shadow-float flex flex-col overflow-hidden border-t sm:border-t-0 sm:border-l border-stone-200/90 animate-in slide-in-from-bottom sm:slide-in-from-right duration-200">
        {/* Mobile Grab handle */}
        <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mt-3 mb-1 sm:hidden shrink-0" />

        {/* Drawer Header */}
        <div className="px-5 py-4 bg-stone-50/80 border-b border-stone-200/80 flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-medium text-stone-500 mb-1">
              <span className="truncate">{projectName}</span>
              <span>·</span>
              <span className="font-semibold text-[#C2410C]">
                S{content.pipelineStage}: {stageInfo.label}
              </span>
            </div>
            <h2
              id="drawer-title"
              className="text-[16px] sm:text-[18px] font-bold text-stone-900 leading-snug"
            >
              {content.title}
            </h2>
            <div className="mt-1.5 flex items-center gap-3 text-[12px] text-stone-600 tabular-nums flex-wrap">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>
                  Checklist Revisi:{' '}
                  <strong className="font-semibold text-stone-900 font-mono">
                    {resolvedCount}/{totalCount}
                  </strong>{' '}
                  Selesai
                </span>
              </span>
              {content.editedVideoUrl && (
                <>
                  <span aria-hidden="true" className="text-stone-300">·</span>
                  <a
                    href={content.editedVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#C2410C] hover:underline font-medium inline-flex items-center gap-1"
                  >
                    <Film className="w-3 h-3" />
                    <span>Buka Video Edit</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Panel Catatan"
            className="w-8 h-8 rounded-lg bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-600 flex items-center justify-center shrink-0 cursor-pointer shadow-xs transition-colors"
          >
            <X className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>

        {/* Feedback List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {feedbacks.length === 0 ? (
            <div className="bg-stone-50 rounded-xl border border-stone-200/70 p-8 text-center my-4">
              <div className="w-10 h-10 rounded-xl bg-white border border-stone-200 text-stone-400 flex items-center justify-center mx-auto mb-2.5">
                <MessageSquare className="w-5 h-5" strokeWidth={1.75} />
              </div>
              <p className="text-[14px] font-bold text-stone-900 mb-1">
                Belum Ada Catatan Asistensi atau Revisi
              </p>
              <p className="text-[12px] text-stone-500 max-w-xs mx-auto">
                Tulis instruksi revisi dengan penanda waktu MM:SS (contoh 00:14) atau catatan umum di bawah.
              </p>
            </div>
          ) : (
            feedbacks.map((item) => (
              <div
                key={item.id}
                className={`p-3.5 sm:p-4 rounded-xl border transition-all ${
                  item.isResolved
                    ? 'bg-stone-50/60 border-stone-200/60 opacity-80'
                    : 'bg-white border-stone-200/90 shadow-card'
                }`}
              >
                <div className="flex items-start gap-3">
                  {/* Resolve Checkbox */}
                  <button
                    type="button"
                    disabled={!userCanResolve}
                    onClick={() => onToggleResolve(item.id, !item.isResolved)}
                    aria-label={
                      item.isResolved
                        ? `Batalkan selesai revisi: ${item.commentText}`
                        : `Tandai selesai revisi: ${item.commentText}`
                    }
                    title={
                      userCanResolve
                        ? 'Klik untuk mengubah status penyelesaian revisi'
                        : 'Hanya Video Editor dan Manager yang dapat mencentang selesai poin revisi'
                    }
                    className={`min-h-[36px] min-w-[36px] -m-1 flex items-center justify-center shrink-0 rounded-lg ${
                      userCanResolve ? 'cursor-pointer hover:bg-stone-100' : 'cursor-not-allowed opacity-60'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center transition-colors border ${
                        item.isResolved
                          ? 'bg-teal-700 text-white border-teal-800'
                          : 'bg-white text-transparent border-stone-300'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                    </span>
                  </button>

                  <div className="flex-1 min-w-0">
                    {/* Timestamp & Author Row */}
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {item.videoTimestamp ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3" strokeWidth={2} />
                            {item.videoTimestamp}
                          </span>
                        ) : (
                          <span className="text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded border border-stone-200">
                            Catatan Umum
                          </span>
                        )}
                        <span className="text-[12px] font-semibold text-stone-900">
                          {item.authorName}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          ({item.authorRole})
                        </span>
                      </div>

                      {(currentUser.role === 'Manager' ||
                        currentUser.id === item.authorId) && (
                        <button
                          type="button"
                          onClick={() => onDeleteFeedback(item.id)}
                          aria-label={`Hapus catatan ${item.commentText}`}
                          className="p-1 text-stone-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                        </button>
                      )}
                    </div>

                    {/* Comment Body */}
                    <p
                      className={`text-[13px] leading-relaxed ${
                        item.isResolved
                          ? 'line-through text-stone-400'
                          : 'text-stone-800'
                      }`}
                    >
                      {item.commentText}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Input Form Footer */}
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-5 bg-stone-50/90 border-t border-stone-200/90 shrink-0 space-y-3"
        >
          {validationError && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-medium flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
              <span>{validationError}</span>
            </div>
          )}

          <div className="grid grid-cols-12 gap-2">
            {/* Timestamp MM:SS */}
            <div className="col-span-4">
              <label
                htmlFor="feedback-timestamp"
                className="block text-[11px] font-medium text-stone-600 mb-1 truncate"
              >
                Timestamp (Opsional)
              </label>
              <div className="relative">
                <Clock
                  className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                  strokeWidth={1.75}
                />
                <input
                  id="feedback-timestamp"
                  type="text"
                  value={timestampInput}
                  onChange={(e) => setTimestampInput(e.target.value)}
                  placeholder="00:14"
                  className="w-full min-h-[38px] pl-7 pr-2 py-1.5 rounded-lg bg-white border border-stone-200 text-[12px] font-mono tabular-nums text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                />
              </div>
            </div>

            {/* Comment Input */}
            <div className="col-span-8">
              <label
                htmlFor="feedback-comment"
                className="block text-[11px] font-medium text-stone-600 mb-1 truncate"
              >
                Instruksi Revisi / Asistensi (Wajib)
              </label>
              <input
                id="feedback-comment"
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={
                  currentUser.role === 'Manager'
                    ? 'Tulis poin koreksi asistensi...'
                    : currentUser.role === 'Videographer'
                    ? 'Tulis catatan lokasi/lighting...'
                    : 'Konfirmasi perbaikan cut/audio...'
                }
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-stone-200 text-[12px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2.5 pt-0.5">
            <span className="text-[10px] text-stone-400">
              Kosongkan timestamp untuk Catatan Umum
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" strokeWidth={2} />
              <span>{submitting ? 'Menyimpan...' : 'Kirim Catatan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
