import { useEffect, useState, useCallback } from 'react';
import {
  ActiveNavTab,
  AssetItem,
  ContentItem,
  Profile,
  Project,
} from './types';
import { LoginView } from './components/LoginView';
import { HeaderBar, BottomNavBar } from './components/HeaderBar';
import { ProjectsDashboard } from './components/ProjectsDashboard';
import { ProjectDetailView } from './components/ProjectDetailView';
import { MyTasksView } from './components/MyTasksView';
import { AssetLibraryView } from './components/AssetLibraryView';
import { FeedbackDrawer } from './components/FeedbackDrawer';
import { AssetCategory, ContentType } from './utils/pipelineRules';

const PERSISTENT_STORAGE_KEY = 'binasync-persistent-auth';

interface StoredSession {
  token: string;
  profile: Profile;
}

const DEFAULT_FALLBACK_MANAGER: Profile = {
  id: '11111111-1111-4111-8111-111111111111',
  uid: 'demo-manager-uid',
  email: 'manager@binaproject.id',
  fullName: 'Ars. Hendra Wijaya',
  role: 'Manager',
  whatsappNumber: '6281234567801',
};

export default function App() {
  const [session, setSession] = useState<StoredSession | null>(() => {
    try {
      const saved = window.localStorage.getItem(PERSISTENT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.token && parsed?.profile) {
          return parsed;
        }
      }
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const initial: StoredSession = {
          token: `binasync-session:${DEFAULT_FALLBACK_MANAGER.id}:${DEFAULT_FALLBACK_MANAGER.uid}:${DEFAULT_FALLBACK_MANAGER.email}`,
          profile: DEFAULT_FALLBACK_MANAGER,
        };
        window.localStorage.setItem(PERSISTENT_STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
    } catch {
      // Ignore storage errors
    }
    return null;
  });

  const [isMobileShellMode, setIsMobileShellMode] = useState(false);
  const [allProfiles, setAllProfiles] = useState<Profile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [contents, setContents] = useState<ContentItem[]>([]);
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveNavTab>('projects');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [drawerContentId, setDrawerContentId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/profiles')
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setAllProfiles(data);
        }
      })
      .catch(() => {});
  }, []);

  const fetchWorkspace = useCallback(async (activeToken: string) => {
    setLoadingWorkspace(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/workspace', {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Gagal memuat data workspace.');
      }
      const data = await res.json();
      setAllProfiles(data.profiles || []);
      setProjects(data.projects || []);
      setContents(data.contents || []);
      setAssets(data.assets || []);
    } catch (err: any) {
      setErrorBanner(err.message || 'Gagal menyinkronkan data dari server.');
    } finally {
      setLoadingWorkspace(false);
    }
  }, []);

  useEffect(() => {
    if (session?.token) {
      fetchWorkspace(session.token);
    }
  }, [session?.token, fetchWorkspace]);

  const handleLoginSuccess = (token: string, profile: Profile) => {
    const nextSession: StoredSession = { token, profile };
    setSession(nextSession);
    try {
      window.localStorage.setItem(PERSISTENT_STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      // Ignore
    }
  };

  const handleSwitchRoleProfile = (targetProfile: Profile) => {
    const token = `binasync-session:${targetProfile.id}:${targetProfile.uid || targetProfile.id}:${targetProfile.email}`;
    handleLoginSuccess(token, targetProfile);
  };

  const handleLogout = () => {
    setSession(null);
    setSelectedProjectId(null);
    setDrawerContentId(null);
    try {
      window.localStorage.removeItem(PERSISTENT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleCreateProject = async (data: {
    projectName: string;
    location: string;
    projectStatus: 'Active' | 'Completed';
  }) => {
    if (!session) return;
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal membuat proyek.');
    await fetchWorkspace(session.token);
  };

  const handleUpdateProject = async (
    projectId: string,
    data: {
      projectName?: string;
      location?: string;
      projectStatus?: 'Active' | 'Completed';
    }
  ) => {
    if (!session) return;
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal memperbarui proyek.');
    await fetchWorkspace(session.token);
  };

  const handleCreateContent = async (data: {
    projectId: string;
    title: string;
    contentType: ContentType;
    visitDate: string;
    pipelineStage: number;
    rawFootageUrl: string;
    videographerId: string | null;
    editorId: string | null;
  }) => {
    if (!session) return;
    const res = await fetch('/api/contents', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal menambahkan item konten.');
    await fetchWorkspace(session.token);
  };

  const handleUpdateContent = async (
    contentId: string,
    updates: Partial<{
      visitDate: string;
      pipelineStage: number;
      rawFootageUrl: string;
      editedVideoUrl: string;
      videographerId: string | null;
      editorId: string | null;
    }>
  ) => {
    if (!session) return;
    const res = await fetch(`/api/contents/${contentId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(updates),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal memperbarui item konten.');
    await fetchWorkspace(session.token);
  };

  const handleAddFeedback = async (
    contentId: string,
    videoTimestamp: string | null,
    commentText: string
  ) => {
    if (!session) return;
    const res = await fetch('/api/feedbacks', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        contentId,
        authorId: session.profile.id,
        authorName: session.profile.fullName,
        authorRole: session.profile.role,
        videoTimestamp,
        commentText,
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal menambahkan catatan.');
    await fetchWorkspace(session.token);
  };

  const handleToggleResolveFeedback = async (feedbackId: string, isResolved: boolean) => {
    if (!session) return;
    const res = await fetch(`/api/feedbacks/${feedbackId}/resolve`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ isResolved }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal memperbarui status revisi.');
    await fetchWorkspace(session.token);
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    if (!session) return;
    const res = await fetch(`/api/feedbacks/${feedbackId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
    });
    if (!res.ok) throw new Error('Gagal menghapus catatan.');
    await fetchWorkspace(session.token);
  };

  const handleCreateAsset = async (data: {
    assetName: string;
    category: AssetCategory;
    description: string;
    driveUrl: string;
  }) => {
    if (!session) return;
    const res = await fetch('/api/assets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify(data),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Gagal menambahkan aset.');
    await fetchWorkspace(session.token);
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!session) return;
    const res = await fetch(`/api/assets/${assetId}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${session.token}`,
      },
    });
    if (!res.ok) throw new Error('Gagal menghapus aset.');
    await fetchWorkspace(session.token);
  };

  if (!session) {
    return (
      <LoginView
        profiles={allProfiles}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  const currentUser = session.profile;
  const selectedProject = projects.find((p) => p.id === selectedProjectId) || null;
  const activeDrawerContent = contents.find((c) => c.id === drawerContentId) || null;
  const activeDrawerProject = activeDrawerContent
    ? projects.find((p) => p.id === activeDrawerContent.projectId)
    : null;

  const myTaskCount = contents.filter((item) => {
    if (currentUser.role === 'Videographer') {
      return item.pipelineStage === 1 || item.pipelineStage === 2;
    }
    if (currentUser.role === 'Editor') {
      return item.pipelineStage === 2 || item.pipelineStage === 3 || item.pipelineStage === 4;
    }
    return item.pipelineStage === 3 || item.pipelineStage === 4 || item.pipelineStage === 5;
  }).length;

  return (
    <div
      className={
        isMobileShellMode
          ? 'min-h-screen bg-stone-200/75 flex justify-center items-start py-4 sm:py-8'
          : 'min-h-screen bg-[#F8F8F6] text-stone-900'
      }
    >
      {/* App Container (Fluid Natural or Mobile Shell Preview) */}
      <div
        className={
          isMobileShellMode
            ? 'w-full max-w-[430px] min-h-[844px] bg-[#F8F8F6] text-stone-900 rounded-3xl shadow-float border border-stone-300 flex flex-col justify-between relative overflow-hidden'
            : 'w-full min-h-screen bg-[#F8F8F6] text-stone-900 flex flex-col justify-between relative'
        }
      >
        <div className="flex-1 flex flex-col">
          <HeaderBar
            currentUser={currentUser}
            allProfiles={allProfiles}
            activeTab={activeTab}
            onSelectTab={(tab) => {
              setActiveTab(tab);
              if (tab !== 'projects') {
                setSelectedProjectId(null);
              }
            }}
            onSwitchRoleProfile={handleSwitchRoleProfile}
            onLogout={handleLogout}
            myTaskCount={myTaskCount}
            selectedProjectName={
              activeTab === 'projects' && selectedProject
                ? selectedProject.projectName
                : null
            }
            onBackFromProject={
              activeTab === 'projects' && selectedProject
                ? () => setSelectedProjectId(null)
                : undefined
            }
            isMobileShellMode={isMobileShellMode}
            onToggleShellMode={() => setIsMobileShellMode(!isMobileShellMode)}
          />

          <main
            className={
              isMobileShellMode
                ? 'flex-1 px-3.5 pt-3.5 pb-6'
                : 'flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-16'
            }
          >
            {errorBanner && (
              <div
                role="alert"
                className="mb-4 p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[12px] font-medium flex items-center justify-between gap-3 shadow-sm"
              >
                <span>{errorBanner}</span>
                <button
                  type="button"
                  onClick={() => fetchWorkspace(session.token)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-stone-800 text-[11px] font-semibold cursor-pointer shrink-0 hover:bg-amber-100 transition-colors"
                >
                  Muat Ulang
                </button>
              </div>
            )}

            {loadingWorkspace && projects.length === 0 ? (
              <div className="space-y-4">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="bg-white rounded-xl border border-stone-200/90 shadow-card p-5 h-44 animate-pulse flex flex-col justify-between"
                  >
                    <div className="space-y-2.5">
                      <div className="h-3 w-1/4 bg-stone-100 rounded" />
                      <div className="h-5 w-2/3 bg-stone-100 rounded" />
                      <div className="h-12 w-full bg-stone-50 rounded-lg" />
                    </div>
                    <div className="h-9 w-full bg-stone-100 rounded-lg" />
                  </div>
                ))}
              </div>
            ) : activeTab === 'projects' ? (
              selectedProject ? (
                <ProjectDetailView
                  project={selectedProject}
                  contents={contents.filter((c) => c.projectId === selectedProject.id)}
                  currentUser={currentUser}
                  allProfiles={allProfiles}
                  onBack={() => setSelectedProjectId(null)}
                  onCreateContent={handleCreateContent}
                  onUpdateContent={handleUpdateContent}
                  onOpenFeedbackDrawer={(c) => setDrawerContentId(c.id)}
                  isWideMode={!isMobileShellMode}
                />
              ) : (
                <ProjectsDashboard
                  projects={projects}
                  contents={contents}
                  currentUser={currentUser}
                  onSelectProject={(projectId) => setSelectedProjectId(projectId)}
                  onCreateProject={handleCreateProject}
                  onUpdateProject={handleUpdateProject}
                  isWideMode={!isMobileShellMode}
                />
              )
            ) : activeTab === 'my-tasks' ? (
              <MyTasksView
                contents={contents}
                projects={projects}
                currentUser={currentUser}
                allProfiles={allProfiles}
                onUpdateContent={handleUpdateContent}
                onOpenFeedbackDrawer={(c) => setDrawerContentId(c.id)}
                onNavigateToProject={(projectId) => {
                  setSelectedProjectId(projectId);
                  setActiveTab('projects');
                }}
              />
            ) : (
              <AssetLibraryView
                assets={assets}
                onCreateAsset={handleCreateAsset}
                onDeleteAsset={handleDeleteAsset}
              />
            )}
          </main>
        </div>

        {/* Sticky Native Bottom Navigation Dock */}
        <BottomNavBar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            if (tab !== 'projects') {
              setSelectedProjectId(null);
            }
          }}
          myTaskCount={myTaskCount}
        />

        {/* Hybrid Timestamp Revision & Asistensi Bottom Sheet */}
        <FeedbackDrawer
          content={activeDrawerContent}
          projectName={activeDrawerProject?.projectName || 'Proyek Rumah'}
          currentUser={currentUser}
          onClose={() => setDrawerContentId(null)}
          onAddFeedback={handleAddFeedback}
          onToggleResolve={handleToggleResolveFeedback}
          onDeleteFeedback={handleDeleteFeedback}
        />
      </div>
    </div>
  );
}
