import React from 'react';
import {
  Building2,
  FolderKanban,
  CheckSquare,
  Library,
  LogOut,
  ArrowLeft,
  Smartphone,
  Monitor,
  Compass,
} from 'lucide-react';
import { ActiveNavTab, Profile } from '../types';
import { UserRole } from '../utils/pipelineRules';

interface HeaderBarProps {
  currentUser: Profile;
  allProfiles: Profile[];
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  onSwitchRoleProfile: (profile: Profile) => void;
  onLogout: () => void;
  myTaskCount: number;
  selectedProjectName?: string | null;
  onBackFromProject?: () => void;
  isMobileShellMode?: boolean;
  onToggleShellMode?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  currentUser,
  allProfiles,
  activeTab,
  onSelectTab,
  onSwitchRoleProfile,
  onLogout,
  myTaskCount,
  selectedProjectName,
  onBackFromProject,
  isMobileShellMode = false,
  onToggleShellMode,
}) => {
  const handleRoleDropdownChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selectedRole = e.target.value as UserRole;
    const preferredEmails: Record<UserRole, string> = {
      Manager: 'manager@binaproject.id',
      Videographer: 'videographer@binaproject.id',
      Editor: 'editor@binaproject.id',
    };
    const targetProfile =
      allProfiles.find((p) => p.email === preferredEmails[selectedRole]) ||
      allProfiles.find((p) => p.role === selectedRole);
    if (targetProfile) {
      onSwitchRoleProfile(targetProfile);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-b border-stone-200/80 shadow-[0_1px_3px_0_rgba(28,25,23,0.03)] px-3.5 sm:px-6 h-[60px] flex items-center justify-between gap-3 shrink-0">
      {/* Left Zone: Back Button if inside Project Detail, otherwise App Brand & Studio Identity */}
      {selectedProjectName && onBackFromProject ? (
        <button
          type="button"
          onClick={onBackFromProject}
          aria-label="Kembali ke Daftar Proyek"
          className="min-h-[42px] pr-2 -ml-1 rounded-xl text-stone-800 hover:text-[#C2410C] flex items-center gap-2 cursor-pointer min-w-0 transition-colors group"
        >
          <div className="w-8 h-8 rounded-lg bg-stone-100 group-hover:bg-[#FFEDD5] flex items-center justify-center shrink-0 border border-stone-200/80 transition-colors">
            <ArrowLeft className="w-4 h-4 text-stone-700 group-hover:text-[#C2410C]" strokeWidth={2} />
          </div>
          <div className="text-left min-w-0">
            <span className="block text-[10px] font-semibold text-stone-500 uppercase tracking-wider leading-none">
              Proyek
            </span>
            <span className="block text-[13px] font-semibold text-stone-900 truncate max-w-[160px] sm:max-w-[260px]">
              {selectedProjectName}
            </span>
          </div>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onSelectTab('projects')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 cursor-pointer focus:outline-none group"
        >
          <div className="w-9 h-9 rounded-xl bg-[#C2410C] text-white flex items-center justify-center shadow-sm shrink-0 group-hover:bg-[#9A3412] transition-colors">
            <Building2 className="w-4 h-4" strokeWidth={2} />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="block text-[16px] font-bold tracking-tight text-stone-900">
                BinaSync
              </span>
              <span className="hidden sm:inline-block text-[9px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded bg-stone-100 text-stone-600 border border-stone-200">
                Studio
              </span>
            </div>
            <span
              data-testid="header-user-name"
              className="block text-[11px] font-medium text-stone-500 truncate max-w-[140px]"
            >
              {currentUser.fullName}
            </span>
          </div>
        </button>
      )}

      {/* Center Zone: Desktop Studio Navigation */}
      <nav
        aria-label="Navigasi Utama"
        className="hidden md:flex items-center gap-1 lg:gap-2 text-[13px] font-medium text-stone-600"
      >
        <button
          type="button"
          onClick={() => onSelectTab('projects')}
          className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'projects'
              ? 'text-[#C2410C] bg-[#FFEDD5]/60 font-semibold border border-[#C2410C]/20'
              : 'hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <FolderKanban className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Proyek Konstruksi</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('my-tasks')}
          className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 tabular-nums ${
            activeTab === 'my-tasks'
              ? 'text-[#C2410C] bg-[#FFEDD5]/60 font-semibold border border-[#C2410C]/20'
              : 'hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Tugasku</span>
          {myTaskCount > 0 && (
            <span
              className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                activeTab === 'my-tasks'
                  ? 'bg-[#C2410C] text-white'
                  : 'bg-stone-200 text-stone-700'
              }`}
            >
              {myTaskCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('assets')}
          className={`px-3 py-1.5 rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'assets'
              ? 'text-[#C2410C] bg-[#FFEDD5]/60 font-semibold border border-[#C2410C]/20'
              : 'hover:text-stone-900 hover:bg-stone-100'
          }`}
        >
          <Library className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Library Aset</span>
        </button>
      </nav>

      {/* Right Zone: Role Switcher Pill + Shell Toggle + Logout */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="bg-stone-50 border border-stone-200/90 rounded-lg px-2.5 py-1 min-h-[36px] flex items-center gap-1.5 hover:border-stone-300 transition-colors">
          <label htmlFor="role-switcher-select" className="sr-only">
            Peran Pengguna Aktif
          </label>
          <div className="w-2 h-2 rounded-full bg-[#C2410C] shrink-0" />
          <select
            id="role-switcher-select"
            aria-label="Peran Pengguna Aktif"
            value={currentUser.role}
            onChange={handleRoleDropdownChange}
            className="bg-transparent text-[11px] sm:text-[12px] font-semibold text-stone-800 focus:outline-none cursor-pointer"
          >
            <option value="Manager">Arsitek Manager</option>
            <option value="Videographer">Videographer Lapangan</option>
            <option value="Editor">Video Editor Studio</option>
          </select>
        </div>

        {onToggleShellMode && (
          <button
            type="button"
            onClick={onToggleShellMode}
            aria-label={isMobileShellMode ? 'Beralih ke layar penuh fluid' : 'Simulasi preview mobile'}
            title={isMobileShellMode ? 'Layar Penuh (Desktop)' : 'Preview Frame Mobile'}
            className="hidden lg:flex min-h-[36px] min-w-[36px] rounded-lg bg-stone-50 border border-stone-200/80 hover:bg-stone-100 text-stone-600 hover:text-stone-900 items-center justify-center transition-colors cursor-pointer"
          >
            {isMobileShellMode ? (
              <Monitor className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <Smartphone className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onLogout}
          aria-label="Keluar Sesi"
          title="Keluar Sesi"
          className="min-h-[36px] min-w-[36px] rounded-lg bg-stone-50 border border-stone-200/80 hover:bg-red-50 text-stone-600 hover:text-red-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" strokeWidth={1.75} />
        </button>
      </div>
    </header>
  );
};

interface BottomNavBarProps {
  activeTab: ActiveNavTab;
  onSelectTab: (tab: ActiveNavTab) => void;
  myTaskCount: number;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  activeTab,
  onSelectTab,
  myTaskCount,
}) => {
  return (
    <nav
      aria-label="Navigasi Bawah Mobile"
      className="md:hidden sticky bottom-0 left-0 right-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-md border-t border-stone-200/90 shadow-[0_-2px_10px_rgba(28,25,23,0.04)] px-3 py-1.5 shrink-0"
    >
      <div className="grid grid-cols-3 gap-2 h-[52px] items-center">
        <button
          type="button"
          onClick={() => onSelectTab('projects')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'projects'
              ? 'text-[#C2410C] bg-[#FFEDD5]/70 font-semibold'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <FolderKanban className="w-4 h-4" strokeWidth={2} />
          <span className="text-[11px] tracking-tight whitespace-nowrap">
            Proyek
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('my-tasks')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer tabular-nums relative ${
            activeTab === 'my-tasks'
              ? 'text-[#C2410C] bg-[#FFEDD5]/70 font-semibold'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <CheckSquare className="w-4 h-4" strokeWidth={2} />
          <span className="text-[11px] tracking-tight whitespace-nowrap">
            Tugasku {myTaskCount > 0 ? `(${myTaskCount})` : ''}
          </span>
          {myTaskCount > 0 && activeTab !== 'my-tasks' && (
            <span className="absolute top-1.5 right-6 w-2 h-2 rounded-full bg-[#C2410C]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onSelectTab('assets')}
          className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-all cursor-pointer ${
            activeTab === 'assets'
              ? 'text-[#C2410C] bg-[#FFEDD5]/70 font-semibold'
              : 'text-stone-600 hover:bg-stone-100'
          }`}
        >
          <Library className="w-4 h-4" strokeWidth={2} />
          <span className="text-[11px] tracking-tight whitespace-nowrap">
            Asset Library
          </span>
        </button>
      </div>
    </nav>
  );
};
