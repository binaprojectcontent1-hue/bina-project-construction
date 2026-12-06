import React, { useState } from 'react';
import { CheckSquare, Filter, Building } from 'lucide-react';
import { ContentItem, Profile, Project } from '../types';
import { ContentCard } from './ContentCard';

interface MyTasksViewProps {
  contents: ContentItem[];
  projects: Project[];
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
  onNavigateToProject: (projectId: string) => void;
}

export const MyTasksView: React.FC<MyTasksViewProps> = ({
  contents,
  projects,
  currentUser,
  allProfiles,
  onUpdateContent,
  onOpenFeedbackDrawer,
  onNavigateToProject,
}) => {
  const [filterMode, setFilterMode] = useState<'role-priority' | 'all-active'>('role-priority');

  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const prioritizedTasks = contents.filter((item) => {
    if (filterMode === 'all-active') {
      return item.pipelineStage < 6;
    }

    if (currentUser.role === 'Videographer') {
      return item.pipelineStage === 1 || item.pipelineStage === 2;
    }

    if (currentUser.role === 'Editor') {
      return item.pipelineStage === 2 || item.pipelineStage === 3 || item.pipelineStage === 4;
    }

    return item.pipelineStage === 3 || item.pipelineStage === 4 || item.pipelineStage === 5;
  });

  const getRoleTaskDescription = () => {
    if (currentUser.role === 'Videographer') {
      return 'Daftar jadwal syuting lapangan (Stage 1) dan verifikasi unggahan tautan Raw Footage (Stage 2).';
    }
    if (currentUser.role === 'Editor') {
      return 'Daftar footage siap diedit (Stage 2), menunggu asistensi (Stage 3), dan daftar perbaikan revisi aktif (Stage 4).';
    }
    return 'Daftar konten yang membutuhkan pemeriksaan asistensi (Stage 3), pemantauan revisi (Stage 4), dan persetujuan tayang (Stage 5).';
  };

  return (
    <div className="space-y-5">
      {/* Studio Header Card */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                Fokus Peran
              </span>
              <span className="text-[11px] font-semibold text-[#C2410C]">
                {currentUser.role}
              </span>
            </div>
            <h1 className="text-[20px] sm:text-[24px] font-bold text-stone-900 tracking-tight leading-tight">
              Tugasku · {currentUser.fullName}
            </h1>
            <p className="text-[13px] text-stone-500 mt-1 max-w-2xl">
              {getRoleTaskDescription()}
            </p>
          </div>

          <div className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200/90 text-stone-600 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setFilterMode('role-priority')}
              className={`min-h-[36px] px-3.5 py-1 rounded-lg text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap text-center ${
                filterMode === 'role-priority'
                  ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/70'
                  : 'hover:text-stone-900'
              }`}
            >
              Prioritas ({currentUser.role})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('all-active')}
              className={`min-h-[36px] px-3.5 py-1 rounded-lg text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap text-center ${
                filterMode === 'all-active'
                  ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/70'
                  : 'hover:text-stone-900'
              }`}
            >
              Semua Berjalan ({contents.filter((c) => c.pipelineStage < 6).length})
            </button>
          </div>
        </div>
      </div>

      {prioritizedTasks.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center mx-auto mb-3">
            <CheckSquare className="w-6 h-6" strokeWidth={2} />
          </div>
          <h2 className="text-[16px] font-bold text-stone-900 mb-1">
            Seluruh Antrean Tugas Selesai
          </h2>
          <p className="text-[13px] text-stone-500 mb-4 max-w-sm mx-auto">
            Tidak ada item konten yang membutuhkan tindakan Anda saat ini.
          </p>
          <button
            type="button"
            onClick={() => setFilterMode('all-active')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 text-[12px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
          >
            <Filter className="w-4 h-4" strokeWidth={1.8} />
            <span>Lihat Seluruh Konten Berjalan</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
          {prioritizedTasks.map((item) => {
            const proj = projectMap.get(item.projectId);
            return (
              <ContentCard
                key={item.id}
                content={item}
                projectName={proj?.projectName || 'Proyek Rumah'}
                currentUser={currentUser}
                allProfiles={allProfiles}
                onUpdateContent={onUpdateContent}
                onOpenFeedbackDrawer={onOpenFeedbackDrawer}
                onShowProjectName={true}
                onNavigateToProject={onNavigateToProject}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};
