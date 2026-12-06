import React, { useState } from 'react';
import {
  Search,
  Plus,
  MapPin,
  ChevronRight,
  Edit3,
  Archive,
  RotateCcw,
  FolderOpen,
  X,
  AlertCircle,
  Building,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { ContentItem, Profile, Project } from '../types';
import { calculateProjectMetrics, canManageProjects } from '../utils/pipelineRules';

interface ProjectsDashboardProps {
  projects: Project[];
  contents: ContentItem[];
  currentUser: Profile;
  onSelectProject: (projectId: string) => void;
  onCreateProject: (data: {
    projectName: string;
    location: string;
    projectStatus: 'Active' | 'Completed';
  }) => Promise<void>;
  onUpdateProject: (
    projectId: string,
    data: {
      projectName?: string;
      location?: string;
      projectStatus?: 'Active' | 'Completed';
    }
  ) => Promise<void>;
  isWideMode?: boolean;
}

export const ProjectsDashboard: React.FC<ProjectsDashboardProps> = ({
  projects,
  contents,
  currentUser,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  isWideMode = true,
}) => {
  const [statusFilter, setStatusFilter] = useState<'Active' | 'Completed'>('Active');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  const [formName, setFormName] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formStatus, setFormStatus] = useState<'Active' | 'Completed'>('Active');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const isManager = canManageProjects(currentUser.role);

  const activeProjectsCount = projects.filter((p) => p.projectStatus === 'Active').length;
  const completedProjectsCount = projects.filter((p) => p.projectStatus === 'Completed').length;
  const totalReviewContents = contents.filter(
    (c) => c.pipelineStage === 3 || c.pipelineStage === 4
  ).length;
  const totalPublishedContents = contents.filter((c) => c.pipelineStage === 6).length;

  const filteredProjects = projects.filter((proj) => {
    const matchesStatus = proj.projectStatus === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      proj.projectName.toLowerCase().includes(q) ||
      proj.location.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const openCreateModal = () => {
    setEditingProject(null);
    setFormName('');
    setFormLocation('');
    setFormStatus('Active');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProject(project);
    setFormName(project.projectName);
    setFormLocation(project.location);
    setFormStatus(project.projectStatus);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleToggleArchive = async (project: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    const nextStatus = project.projectStatus === 'Active' ? 'Completed' : 'Active';
    await onUpdateProject(project.id, { projectStatus: nextStatus });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formName.trim() || !formLocation.trim()) {
      setFormError('Nama proyek rumah dan lokasi wajib diisi.');
      return;
    }

    setSaving(true);
    try {
      if (editingProject) {
        await onUpdateProject(editingProject.id, {
          projectName: formName.trim(),
          location: formLocation.trim(),
          projectStatus: formStatus,
        });
      } else {
        await onCreateProject({
          projectName: formName.trim(),
          location: formLocation.trim(),
          projectStatus: formStatus,
        });
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err.message || 'Gagal menyimpan proyek rumah.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Architectural Studio Hero Banner & KPI Summary */}
      <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-4 sm:p-6 relative overflow-hidden">
        {/* Subtle decorative blueprint accent line */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#C2410C] via-amber-600 to-stone-300" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                Dashboard Studio
              </span>
              <span className="text-[11px] font-medium text-stone-400">
                Pipeline Dokumentasi Lapangan
              </span>
            </div>
            <h1 className="text-[20px] sm:text-[24px] font-bold text-stone-900 tracking-tight leading-tight">
              Proyek Konstruksi Rumah
            </h1>
          </div>

          {isManager && (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] sm:text-[13px] font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Tambah Proyek Baru</span>
            </button>
          )}
        </div>

        {/* 4-Stat Architectural Metric Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 tabular-nums">
          <div className="bg-stone-50/80 rounded-xl p-3 border border-stone-200/80">
            <span className="block text-[11px] font-medium text-stone-500 mb-1">
              Proyek Aktif
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] sm:text-[24px] font-bold text-stone-900 leading-none">
                {activeProjectsCount}
              </span>
              <span className="text-[11px] font-mono text-stone-400">site aktif</span>
            </div>
          </div>

          <div className="bg-amber-50/70 rounded-xl p-3 border border-amber-200/80">
            <span className="block text-[11px] font-medium text-amber-800 mb-1 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Butuh Asistensi/Revisi
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] sm:text-[24px] font-bold text-amber-900 leading-none">
                {totalReviewContents}
              </span>
              <span className="text-[11px] font-mono text-amber-700">video</span>
            </div>
          </div>

          <div className="bg-teal-50/70 rounded-xl p-3 border border-teal-200/80">
            <span className="block text-[11px] font-medium text-teal-800 mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Konten Selesai / Tayang
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] sm:text-[24px] font-bold text-teal-900 leading-none">
                {totalPublishedContents}
              </span>
              <span className="text-[11px] font-mono text-teal-700">published</span>
            </div>
          </div>

          <div className="bg-stone-50/80 rounded-xl p-3 border border-stone-200/80">
            <span className="block text-[11px] font-medium text-stone-500 mb-1">
              Arsip Selesai
            </span>
            <div className="flex items-baseline gap-2">
              <span className="text-[22px] sm:text-[24px] font-bold text-stone-900 leading-none">
                {completedProjectsCount}
              </span>
              <span className="text-[11px] font-mono text-stone-400">proyek</span>
            </div>
          </div>
        </div>
      </div>

      {/* Control Bar: Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter Status Proyek"
          className="inline-flex bg-stone-100 p-1 rounded-xl border border-stone-200/90 text-stone-600"
        >
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'Active'}
            onClick={() => setStatusFilter('Active')}
            className={`min-h-[36px] px-4 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap tabular-nums text-center ${
              statusFilter === 'Active'
                ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/60'
                : 'hover:text-stone-900'
            }`}
          >
            Proyek Aktif ({activeProjectsCount})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={statusFilter === 'Completed'}
            onClick={() => setStatusFilter('Completed')}
            className={`min-h-[36px] px-4 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer whitespace-nowrap tabular-nums text-center ${
              statusFilter === 'Completed'
                ? 'bg-white text-stone-900 font-semibold shadow-sm border border-stone-200/60'
                : 'hover:text-stone-900'
            }`}
          >
            Arsip Selesai ({completedProjectsCount})
          </button>
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            strokeWidth={1.75}
          />
          <input
            type="search"
            aria-label="Cari nama proyek rumah"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari proyek atau lokasi..."
            className="w-full min-h-[38px] pl-9 pr-3.5 py-1.5 rounded-xl bg-white border border-stone-200/90 text-[13px] text-stone-900 placeholder-stone-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
          />
        </div>
      </div>

      {/* Projects Grid: Architectural Blueprint Framing */}
      {filteredProjects.length === 0 ? (
        <div className="bg-white rounded-2xl border border-stone-200/90 shadow-card p-10 text-center">
          <div className="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 text-stone-400 flex items-center justify-center mx-auto mb-3">
            <FolderOpen className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h2 className="text-[16px] font-semibold text-stone-900 mb-1">
            Tidak Ada Proyek Ditemukan
          </h2>
          <p className="text-[13px] text-stone-500 mb-4 max-w-sm mx-auto">
            Belum ada proyek dengan status {statusFilter} yang sesuai kriteria pencarian Anda.
          </p>
          {isManager && statusFilter === 'Active' && (
            <button
              type="button"
              onClick={openCreateModal}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" strokeWidth={2} />
              <span>Buat Proyek Baru</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {filteredProjects.map((project, idx) => {
            const projectContents = contents.filter((c) => c.projectId === project.id);
            const metrics = calculateProjectMetrics(projectContents);
            const needsAttentionCount = projectContents.filter(
              (c) => c.pipelineStage === 3 || c.pipelineStage === 4
            ).length;
            const projectCode = `#PRJ-${String(idx + 1).padStart(2, '0')}`;

            return (
              <article
                key={project.id}
                className="bg-white rounded-2xl border border-stone-200/90 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between group overflow-hidden"
              >
                {/* Blueprint Card Top Zone */}
                <div className="p-4 sm:p-5">
                  {/* Framing Header: Project Monospace Code + Location & Status Pill */}
                  <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-stone-100">
                    <span className="font-mono text-[11px] font-semibold text-stone-500 bg-stone-100 px-2 py-0.5 rounded border border-stone-200/80">
                      {projectCode}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                        project.projectStatus === 'Active'
                          ? 'bg-[#FFEDD5]/70 text-[#C2410C] border-[#C2410C]/20'
                          : 'bg-teal-50 text-teal-700 border-teal-200'
                      }`}
                    >
                      {project.projectStatus === 'Active' ? 'Aktif' : 'Arsip Selesai'}
                    </span>
                  </div>

                  {/* Location Tag */}
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500 mb-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#C2410C] shrink-0" strokeWidth={2} />
                    <span className="truncate">{project.location}</span>
                  </div>

                  {/* Project Title */}
                  <h2 className="text-[16px] sm:text-[17px] font-bold text-stone-900 tracking-tight leading-snug mb-3.5 group-hover:text-[#C2410C] transition-colors">
                    {project.projectName}
                  </h2>

                  {/* Segmented Architectural Progress Bar */}
                  <div className="mb-4 bg-stone-50/80 p-2.5 rounded-xl border border-stone-200/70">
                    <div className="flex items-center justify-between text-[11px] font-medium text-stone-600 mb-1.5 tabular-nums">
                      <span className="flex items-center gap-1">
                        <Building className="w-3 h-3 text-stone-400" />
                        <span>Progres Dokumentasi</span>
                      </span>
                      <span className="font-mono font-semibold text-stone-900">
                        {metrics.progressPercentage}%
                      </span>
                    </div>

                    {/* Segmented bar: 5 segments */}
                    <div className="grid grid-cols-5 gap-1 h-1.5">
                      {[20, 40, 60, 80, 100].map((threshold, sIdx) => {
                        const isFilled = metrics.progressPercentage >= threshold;
                        return (
                          <div
                            key={sIdx}
                            className={`rounded-full transition-colors ${
                              isFilled
                                ? metrics.progressPercentage === 100
                                  ? 'bg-teal-600'
                                  : 'bg-[#C2410C]'
                                : 'bg-stone-200'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Contextual Alert Highlight if video needs attention */}
                  {needsAttentionCount > 0 && (
                    <div className="mb-3.5 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200/90 text-amber-900 text-[11px] font-medium flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" strokeWidth={2} />
                      <span className="truncate">
                        <strong>{needsAttentionCount} konten</strong> menunggu asistensi/revisi
                      </span>
                    </div>
                  )}

                  {/* 3-Column Metrics */}
                  <div className="grid grid-cols-3 gap-1.5 bg-stone-50 rounded-xl p-2 text-center tabular-nums border border-stone-200/60">
                    <div>
                      <span className="block text-[15px] font-bold text-stone-900 leading-tight">
                        {metrics.totalCount}
                      </span>
                      <span className="block text-[10px] text-stone-500 font-medium">
                        Total Konten
                      </span>
                    </div>
                    <div>
                      <span className="block text-[15px] font-bold text-amber-800 leading-tight">
                        {metrics.inProgressCount}
                      </span>
                      <span className="block text-[10px] text-stone-500 font-medium">
                        Diproduksi
                      </span>
                    </div>
                    <div>
                      <span className="block text-[15px] font-bold text-teal-800 leading-tight">
                        {metrics.publishedCount}
                      </span>
                      <span className="block text-[10px] text-stone-500 font-medium">
                        Tayang
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="p-3 sm:p-4 bg-stone-50/60 border-t border-stone-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project.id)}
                    className="flex-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[12px] font-semibold transition-colors flex items-center justify-between cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <span>Buka Alur Proyek</span>
                    <ChevronRight className="w-4 h-4" strokeWidth={2} />
                  </button>

                  {isManager && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={(e) => openEditModal(project, e)}
                        aria-label={`Edit proyek ${project.projectName}`}
                        title="Edit Proyek"
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-600 hover:text-stone-900 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" strokeWidth={2} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleToggleArchive(project, e)}
                        aria-label={
                          project.projectStatus === 'Active'
                            ? `Arsipkan proyek ${project.projectName}`
                            : `Aktifkan kembali proyek ${project.projectName}`
                        }
                        title={
                          project.projectStatus === 'Active'
                            ? 'Tandai Selesai / Arsipkan'
                            : 'Kembalikan ke Proyek Aktif'
                        }
                        className="min-h-[38px] min-w-[38px] rounded-xl bg-white border border-stone-200/80 hover:bg-stone-100 text-stone-600 hover:text-stone-900 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        {project.projectStatus === 'Active' ? (
                          <Archive className="w-3.5 h-3.5" strokeWidth={2} />
                        ) : (
                          <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Tambah / Edit Proyek (Responsive Center Modal on Desktop, Bottom Sheet on Mobile) */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-900/50 backdrop-blur-xs p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
        >
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-float p-5 sm:p-6 border border-stone-200/90">
            <div className="w-10 h-1 bg-stone-300 rounded-full mx-auto mb-3 sm:hidden" />
            <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-stone-100">
              <h2
                id="project-modal-title"
                className="text-[16px] sm:text-[18px] font-bold text-stone-900"
              >
                {editingProject ? 'Edit Proyek Konstruksi' : 'Tambah Proyek Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Tutup modal proyek"
                className="w-8 h-8 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-600 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-medium"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="project-name-input"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Nama Proyek Rumah
                </label>
                <input
                  id="project-name-input"
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Villa Tropis Kav. 08 — Sentul"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="project-location-input"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Lokasi Proyek
                </label>
                <input
                  id="project-location-input"
                  type="text"
                  value={formLocation}
                  onChange={(e) => setFormLocation(e.target.value)}
                  placeholder="Contoh: Sentul City, Bogor"
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="project-status-select"
                  className="block text-[12px] font-medium text-stone-700 mb-1"
                >
                  Status Proyek
                </label>
                <select
                  id="project-status-select"
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as 'Active' | 'Completed')}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-stone-50 border border-stone-200 text-[13px] font-medium text-stone-900 focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:bg-white"
                >
                  <option value="Active">Active (Sedang Berjalan)</option>
                  <option value="Completed">Completed (Arsip Selesai)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-[13px] font-medium cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-[13px] font-semibold cursor-pointer transition-colors shadow-sm"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Proyek'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
