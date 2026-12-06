import { desc, eq, asc } from 'drizzle-orm';
import { db, isDatabaseConfigured } from './index.ts';
import { users, profiles, projects, contents, feedbacks, assets } from './schema.ts';
import { normalizeHttpsUrl, normalizeTimestamp } from '../utils/pipelineRules.ts';

// In-Memory Seed Store Fallback for local development or when PostgreSQL is not configured
interface MemoryProfile {
  id: string;
  uid: string | null;
  email: string;
  passwordHash: string;
  fullName: string;
  role: string;
  whatsappNumber: string;
  createdAt: Date;
}

interface MemoryProject {
  id: string;
  projectName: string;
  location: string;
  projectStatus: 'Active' | 'Completed';
  createdAt: Date;
  updatedAt: Date;
}

interface MemoryContent {
  id: string;
  projectId: string;
  title: string;
  contentType: string;
  visitDate: string;
  pipelineStage: number;
  rawFootageUrl: string;
  editedVideoUrl: string;
  videographerId: string | null;
  editorId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface MemoryFeedback {
  id: string;
  contentId: string;
  authorId: string | null;
  authorName: string;
  authorRole: string;
  videoTimestamp: string | null;
  commentText: string;
  isResolved: boolean;
  createdAt: Date;
}

interface MemoryAsset {
  id: string;
  assetName: string;
  category: string;
  description: string;
  driveUrl: string;
  createdAt: Date;
}

// Initial seed data
const memoryProfiles: MemoryProfile[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    uid: 'demo-manager-uid',
    email: 'manager@binaproject.id',
    passwordHash: 'binasync2026',
    fullName: 'Ars. Hendra Wijaya',
    role: 'Manager',
    whatsappNumber: '6281234567801',
    createdAt: new Date('2026-01-01T08:00:00Z'),
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    uid: 'demo-videographer-uid',
    email: 'videographer@binaproject.id',
    passwordHash: 'binasync2026',
    fullName: 'Dimas Pratama',
    role: 'Videographer',
    whatsappNumber: '6281234567802',
    createdAt: new Date('2026-01-01T08:00:00Z'),
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    uid: 'demo-editor-uid',
    email: 'editor@binaproject.id',
    passwordHash: 'binasync2026',
    fullName: 'Raka Mahendra',
    role: 'Editor',
    whatsappNumber: '6281234567803',
    createdAt: new Date('2026-01-01T08:00:00Z'),
  },
];

const memoryProjects: MemoryProject[] = [
  {
    id: 'p1111111-1111-4111-8111-111111111111',
    projectName: 'Villa Tropis Kav. 08 — Sentul',
    location: 'Sentul City, Bogor',
    projectStatus: 'Active',
    createdAt: new Date('2026-10-01T08:00:00Z'),
    updatedAt: new Date('2026-11-10T08:00:00Z'),
  },
  {
    id: 'p2222222-2222-4222-8222-222222222222',
    projectName: 'Rumah Minimalis Modern — Alam Sutera',
    location: 'Tangerang Selatan, Banten',
    projectStatus: 'Active',
    createdAt: new Date('2026-10-15T08:00:00Z'),
    updatedAt: new Date('2026-11-05T08:00:00Z'),
  },
  {
    id: 'p3333333-3333-4333-8333-333333333333',
    projectName: 'Paviliun Kayu & Kaca — Bandung',
    location: 'Dago Atas, Bandung',
    projectStatus: 'Completed',
    createdAt: new Date('2026-09-01T08:00:00Z'),
    updatedAt: new Date('2026-10-20T08:00:00Z'),
  },
];

const memoryContents: MemoryContent[] = [
  {
    id: 'c1111111-1111-4111-8111-111111111111',
    projectId: 'p1111111-1111-4111-8111-111111111111',
    title: 'Inspeksi Pengecoran Tangga Melayang & Void',
    contentType: 'Reels',
    visitDate: '2026-11-15',
    pipelineStage: 3, // Asistensi
    rawFootageUrl: 'https://drive.google.com/drive/folders/1BinaTropis-Sentul-Raw01',
    editedVideoUrl: 'https://drive.google.com/file/d/1BinaTropis-Sentul-Cut01/view',
    videographerId: '22222222-2222-4222-8222-222222222222',
    editorId: '33333333-3333-4333-8333-333333333333',
    createdAt: new Date('2026-11-01T10:00:00Z'),
    updatedAt: new Date('2026-11-08T10:00:00Z'),
  },
  {
    id: 'c2222222-2222-4222-8222-222222222222',
    projectId: 'p1111111-1111-4111-8111-111111111111',
    title: 'Room Tour Progress Fasad Bata Ekspos & Kisi Kayu',
    contentType: 'TikTok',
    visitDate: '2026-11-18',
    pipelineStage: 4, // Revisi
    rawFootageUrl: 'https://drive.google.com/drive/folders/1BinaTropis-Sentul-Raw02',
    editedVideoUrl: 'https://drive.google.com/file/d/1BinaTropis-Sentul-Cut02/view',
    videographerId: '22222222-2222-4222-8222-222222222222',
    editorId: '33333333-3333-4333-8333-333333333333',
    createdAt: new Date('2026-11-03T10:00:00Z'),
    updatedAt: new Date('2026-11-09T10:00:00Z'),
  },
  {
    id: 'c3333333-3333-4333-8333-333333333333',
    projectId: 'p1111111-1111-4111-8111-111111111111',
    title: 'Detail Arsitektur: Instalasi Skylight Kamar Utama',
    contentType: 'YouTube Shorts',
    visitDate: '2026-11-20',
    pipelineStage: 2, // Footage Uploaded
    rawFootageUrl: 'https://drive.google.com/drive/folders/1BinaTropis-Sentul-Raw03',
    editedVideoUrl: '',
    videographerId: '22222222-2222-4222-8222-222222222222',
    editorId: '33333333-3333-4333-8333-333333333333',
    createdAt: new Date('2026-11-05T10:00:00Z'),
    updatedAt: new Date('2026-11-05T10:00:00Z'),
  },
  {
    id: 'c4444444-4444-4444-8444-444444444444',
    projectId: 'p1111111-1111-4111-8111-111111111111',
    title: 'Episode Penuh: Transformasi Desain Denah ke Lapangan',
    contentType: 'YouTube Long-form',
    visitDate: '2026-11-10',
    pipelineStage: 6, // Published
    rawFootageUrl: 'https://drive.google.com/drive/folders/1BinaTropis-Sentul-Raw04',
    editedVideoUrl: 'https://drive.google.com/file/d/1BinaTropis-Sentul-FinalMaster/view',
    videographerId: '22222222-2222-4222-8222-222222222222',
    editorId: '33333333-3333-4333-8333-333333333333',
    createdAt: new Date('2026-10-25T10:00:00Z'),
    updatedAt: new Date('2026-11-10T10:00:00Z'),
  },
  {
    id: 'c5555555-5555-4555-8555-555555555555',
    projectId: 'p2222222-2222-4222-8222-222222222222',
    title: 'Pemasangan Kusen Aluminium & Kaca Low-E Alam Sutera',
    contentType: 'Reels',
    visitDate: '2026-11-22',
    pipelineStage: 1, // Schedule Shoot
    rawFootageUrl: '',
    editedVideoUrl: '',
    videographerId: '22222222-2222-4222-8222-222222222222',
    editorId: '33333333-3333-4333-8333-333333333333',
    createdAt: new Date('2026-11-06T10:00:00Z'),
    updatedAt: new Date('2026-11-06T10:00:00Z'),
  },
];

const memoryFeedbacks: MemoryFeedback[] = [
  {
    id: 'fb111111-1111-4111-8111-111111111111',
    contentId: 'c1111111-1111-4111-8111-111111111111',
    authorId: '11111111-1111-4111-8111-111111111111',
    authorName: 'Ars. Hendra Wijaya',
    authorRole: 'Manager',
    videoTimestamp: '00:14',
    commentText: 'Potongan transisi void terasa terlalu cepat, tambahkan slow motion 50% di bagian ekspos struktur baja.',
    isResolved: false,
    createdAt: new Date('2026-11-08T11:00:00Z'),
  },
  {
    id: 'fb222222-2222-4222-8222-222222222222',
    contentId: 'c1111111-1111-4111-8111-111111111111',
    authorId: '11111111-1111-4111-8111-111111111111',
    authorName: 'Ars. Hendra Wijaya',
    authorRole: 'Manager',
    videoTimestamp: '00:32',
    commentText: 'Audio ambience desiran angin agak bocor, tolong reduksi noise floor.',
    isResolved: true,
    createdAt: new Date('2026-11-08T11:30:00Z'),
  },
  {
    id: 'fb333333-3333-4333-8333-333333333333',
    contentId: 'c2222222-2222-4222-8222-222222222222',
    authorId: '11111111-1111-4111-8111-111111111111',
    authorName: 'Ars. Hendra Wijaya',
    authorRole: 'Manager',
    videoTimestamp: '00:08',
    commentText: 'Warna bata ekspos agak terlalu merah jenuh, lakukan colour grading ke arah terracotta natural.',
    isResolved: false,
    createdAt: new Date('2026-11-09T09:00:00Z'),
  },
];

const memoryAssets: MemoryAsset[] = [
  {
    id: 'a1111111-1111-4111-8111-111111111111',
    assetName: 'Drone Kawasan Sentul Hills 4K 60fps',
    category: 'Drone Kawasan',
    description: 'Landscape perbukitan Sentul saat golden hour pagi hari, cocok untuk bumper awal video.',
    driveUrl: 'https://drive.google.com/drive/folders/1Bina-Asset-DroneSentul',
    createdAt: new Date('2026-10-01T08:00:00Z'),
  },
  {
    id: 'a2222222-2222-4222-8222-222222222222',
    assetName: 'Macro Detail: Tekstur Travertine & Beton Kamprot',
    category: 'Detail Material',
    description: 'Close-up tekstur batu alam travertine putih dan finishing dinding kamprot arsitektur.',
    driveUrl: 'https://drive.google.com/drive/folders/1Bina-Asset-MaterialMacro',
    createdAt: new Date('2026-10-10T08:00:00Z'),
  },
  {
    id: 'a3333333-3333-4333-8333-333333333333',
    assetName: 'Bumper Animasi Logo BinaSync & Lower-Third Studio',
    category: 'Template Grafis & Bumper',
    description: 'Template After Effects & Premiere MOGRT dengan font Inter & warna terakota.',
    driveUrl: 'https://drive.google.com/drive/folders/1Bina-Asset-Templates',
    createdAt: new Date('2026-10-15T08:00:00Z'),
  },
  {
    id: 'a4444444-4444-4444-8444-444444444444',
    assetName: 'Musik Akustik Minimalis & SFX Konstruksi Halus',
    category: 'Musik & SFX',
    description: 'Audio latar akustik petikan gitar tenang dan suara ambience ruangan lapang.',
    driveUrl: 'https://drive.google.com/drive/folders/1Bina-Asset-AudioSFX',
    createdAt: new Date('2026-10-20T08:00:00Z'),
  },
];

function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function getOrCreateUser(uid: string, email: string) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .insert(users)
        .values({ uid, email })
        .onConflictDoUpdate({
          target: users.uid,
          set: { email },
        })
        .returning();
      return result[0];
    } catch (error) {
      console.warn('Database query failed in getOrCreateUser, using memory store:', error);
    }
  }
  return { id: 1, uid, email, createdAt: new Date() };
}

export async function getAllProfiles() {
  if (isDatabaseConfigured() && db) {
    try {
      return await db.select().from(profiles).orderBy(asc(profiles.fullName));
    } catch (error) {
      console.warn('Database query failed in getAllProfiles, using memory store:', error);
    }
  }
  return [...memoryProfiles].sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export async function findOrCreateProfileForAuth(params: {
  uid: string;
  email: string;
  fullName?: string;
  role?: string;
  whatsappNumber?: string;
  profileId?: string;
}) {
  if (isDatabaseConfigured() && db) {
    try {
      await getOrCreateUser(params.uid, params.email);

      if (params.profileId) {
        const byId = await db
          .select()
          .from(profiles)
          .where(eq(profiles.id, params.profileId));
        if (byId.length > 0) return byId[0];
      }

      const byEmail = await db
        .select()
        .from(profiles)
        .where(eq(profiles.email, params.email));
      if (byEmail.length > 0) {
        return byEmail[0];
      }

      const byUid = await db
        .select()
        .from(profiles)
        .where(eq(profiles.uid, params.uid));
      if (byUid.length > 0) {
        return byUid[0];
      }

      const inserted = await db
        .insert(profiles)
        .values({
          uid: params.uid,
          email: params.email,
          fullName: params.fullName || params.email.split('@')[0] || 'Anggota Tim BinaSync',
          role: params.role || 'Manager',
          whatsappNumber: params.whatsappNumber || '6281234567801',
        })
        .onConflictDoUpdate({
          target: profiles.email,
          set: {
            uid: params.uid,
          },
        })
        .returning();

      return inserted[0];
    } catch (error) {
      console.warn('Database query failed in findOrCreateProfileForAuth, using memory store:', error);
    }
  }

  // Memory fallback
  const matched =
    (params.profileId && memoryProfiles.find((p) => p.id === params.profileId)) ||
    memoryProfiles.find((p) => p.email.toLowerCase() === params.email.toLowerCase()) ||
    memoryProfiles.find((p) => p.uid === params.uid);

  if (matched) {
    if (params.uid && !matched.uid) matched.uid = params.uid;
    return matched;
  }

  const newProfile: MemoryProfile = {
    id: params.profileId || generateUuid(),
    uid: params.uid,
    email: params.email,
    passwordHash: 'binasync2026',
    fullName: params.fullName || params.email.split('@')[0] || 'Anggota Tim BinaSync',
    role: params.role || 'Manager',
    whatsappNumber: params.whatsappNumber || '6281234567801',
    createdAt: new Date(),
  };
  memoryProfiles.push(newProfile);
  return newProfile;
}

export async function updateProfileRoleOrDetails(
  profileId: string,
  updates: { fullName?: string; role?: string; whatsappNumber?: string }
) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .update(profiles)
        .set(updates)
        .where(eq(profiles.id, profileId))
        .returning();
      if (result.length > 0) return result[0];
    } catch (error) {
      console.warn('Database query failed in updateProfileRoleOrDetails, using memory store:', error);
    }
  }

  const profile = memoryProfiles.find((p) => p.id === profileId);
  if (profile) {
    if (updates.fullName !== undefined) profile.fullName = updates.fullName;
    if (updates.role !== undefined) profile.role = updates.role;
    if (updates.whatsappNumber !== undefined) profile.whatsappNumber = updates.whatsappNumber;
    return profile;
  }
  throw new Error('Profil tidak ditemukan.');
}

export async function getAllWorkspaceData() {
  if (isDatabaseConfigured() && db) {
    try {
      const [allProfiles, allProjects, allContents, allFeedbacks, allAssets] =
        await Promise.all([
          db.select().from(profiles).orderBy(asc(profiles.fullName)),
          db.select().from(projects).orderBy(desc(projects.updatedAt)),
          db.select().from(contents).orderBy(asc(contents.visitDate), desc(contents.createdAt)),
          db.select().from(feedbacks).orderBy(asc(feedbacks.createdAt)),
          db.select().from(assets).orderBy(desc(assets.createdAt)),
        ]);

      const profileMap = new Map(allProfiles.map((p) => [p.id, p]));
      const feedbacksByContent = new Map<string, typeof allFeedbacks>();
      for (const fb of allFeedbacks) {
        const list = feedbacksByContent.get(fb.contentId) || [];
        list.push(fb);
        feedbacksByContent.set(fb.contentId, list);
      }

      const enrichedContents = allContents.map((c) => ({
        ...c,
        videographer: c.videographerId ? profileMap.get(c.videographerId) || null : null,
        editor: c.editorId ? profileMap.get(c.editorId) || null : null,
        feedbacks: feedbacksByContent.get(c.id) || [],
      }));

      return {
        profiles: allProfiles,
        projects: allProjects,
        contents: enrichedContents,
        assets: allAssets,
      };
    } catch (error) {
      console.warn('Database query failed in getAllWorkspaceData, using memory store:', error);
    }
  }

  // Memory fallback
  const profileMap = new Map(memoryProfiles.map((p) => [p.id, p]));
  const feedbacksByContent = new Map<string, MemoryFeedback[]>();
  for (const fb of memoryFeedbacks) {
    const list = feedbacksByContent.get(fb.contentId) || [];
    list.push(fb);
    feedbacksByContent.set(fb.contentId, list);
  }

  const enrichedContents = memoryContents.map((c) => ({
    ...c,
    videographer: c.videographerId ? profileMap.get(c.videographerId) || null : null,
    editor: c.editorId ? profileMap.get(c.editorId) || null : null,
    feedbacks: feedbacksByContent.get(c.id) || [],
  }));

  return {
    profiles: [...memoryProfiles],
    projects: [...memoryProjects].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()),
    contents: enrichedContents,
    assets: [...memoryAssets].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
  };
}

export async function createProjectRecord(data: {
  projectName: string;
  location: string;
  projectStatus?: 'Active' | 'Completed';
}) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .insert(projects)
        .values({
          projectName: data.projectName.trim(),
          location: data.location.trim(),
          projectStatus: data.projectStatus || 'Active',
        })
        .returning();
      return result[0];
    } catch (error) {
      console.warn('Database query failed in createProjectRecord, using memory store:', error);
    }
  }

  const newProject: MemoryProject = {
    id: generateUuid(),
    projectName: data.projectName.trim(),
    location: data.location.trim(),
    projectStatus: data.projectStatus || 'Active',
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  memoryProjects.unshift(newProject);
  return newProject;
}

export async function updateProjectRecord(
  id: string,
  data: { projectName?: string; location?: string; projectStatus?: 'Active' | 'Completed' }
) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .update(projects)
        .set({
          ...(data.projectName !== undefined ? { projectName: data.projectName.trim() } : {}),
          ...(data.location !== undefined ? { location: data.location.trim() } : {}),
          ...(data.projectStatus !== undefined ? { projectStatus: data.projectStatus } : {}),
          updatedAt: new Date(),
        })
        .where(eq(projects.id, id))
        .returning();
      if (result.length > 0) return result[0];
    } catch (error) {
      console.warn('Database query failed in updateProjectRecord, using memory store:', error);
    }
  }

  const proj = memoryProjects.find((p) => p.id === id);
  if (proj) {
    if (data.projectName !== undefined) proj.projectName = data.projectName.trim();
    if (data.location !== undefined) proj.location = data.location.trim();
    if (data.projectStatus !== undefined) proj.projectStatus = data.projectStatus;
    proj.updatedAt = new Date();
    return proj;
  }
  throw new Error('Proyek tidak ditemukan.');
}

export async function deleteProjectRecord(id: string) {
  if (isDatabaseConfigured() && db) {
    try {
      await db.delete(projects).where(eq(projects.id, id));
      return { success: true };
    } catch (error) {
      console.warn('Database query failed in deleteProjectRecord, using memory store:', error);
    }
  }

  const idx = memoryProjects.findIndex((p) => p.id === id);
  if (idx !== -1) {
    memoryProjects.splice(idx, 1);
  }
  return { success: true };
}

export async function createContentRecord(data: {
  projectId: string;
  title: string;
  contentType: string;
  visitDate: string;
  pipelineStage?: number;
  rawFootageUrl?: string;
  editedVideoUrl?: string;
  videographerId?: string | null;
  editorId?: string | null;
}) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .insert(contents)
        .values({
          projectId: data.projectId,
          title: data.title.trim(),
          contentType: data.contentType,
          visitDate: data.visitDate,
          pipelineStage: data.pipelineStage || 1,
          rawFootageUrl: normalizeHttpsUrl(data.rawFootageUrl),
          editedVideoUrl: normalizeHttpsUrl(data.editedVideoUrl),
          videographerId: data.videographerId || null,
          editorId: data.editorId || null,
        })
        .returning();

      await db
        .update(projects)
        .set({ updatedAt: new Date() })
        .where(eq(projects.id, data.projectId));

      return result[0];
    } catch (error) {
      console.warn('Database query failed in createContentRecord, using memory store:', error);
    }
  }

  const newContent: MemoryContent = {
    id: generateUuid(),
    projectId: data.projectId,
    title: data.title.trim(),
    contentType: data.contentType,
    visitDate: data.visitDate,
    pipelineStage: data.pipelineStage || 1,
    rawFootageUrl: normalizeHttpsUrl(data.rawFootageUrl),
    editedVideoUrl: normalizeHttpsUrl(data.editedVideoUrl),
    videographerId: data.videographerId || null,
    editorId: data.editorId || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  memoryContents.unshift(newContent);

  const proj = memoryProjects.find((p) => p.id === data.projectId);
  if (proj) proj.updatedAt = new Date();

  return newContent;
}

export async function updateContentRecord(
  id: string,
  data: {
    title?: string;
    contentType?: string;
    visitDate?: string;
    pipelineStage?: number;
    rawFootageUrl?: string;
    editedVideoUrl?: string;
    videographerId?: string | null;
    editorId?: string | null;
  }
) {
  if (isDatabaseConfigured() && db) {
    try {
      const updatePayload: Record<string, unknown> = {
        updatedAt: new Date(),
      };
      if (data.title !== undefined) updatePayload.title = data.title.trim();
      if (data.contentType !== undefined) updatePayload.contentType = data.contentType;
      if (data.visitDate !== undefined) updatePayload.visitDate = data.visitDate;
      if (data.pipelineStage !== undefined) updatePayload.pipelineStage = data.pipelineStage;
      if (data.rawFootageUrl !== undefined) {
        updatePayload.rawFootageUrl = normalizeHttpsUrl(data.rawFootageUrl);
      }
      if (data.editedVideoUrl !== undefined) {
        updatePayload.editedVideoUrl = normalizeHttpsUrl(data.editedVideoUrl);
      }
      if (data.videographerId !== undefined) updatePayload.videographerId = data.videographerId;
      if (data.editorId !== undefined) updatePayload.editorId = data.editorId;

      const result = await db
        .update(contents)
        .set(updatePayload)
        .where(eq(contents.id, id))
        .returning();
      if (result.length > 0) return result[0];
    } catch (error) {
      console.warn('Database query failed in updateContentRecord, using memory store:', error);
    }
  }

  const item = memoryContents.find((c) => c.id === id);
  if (item) {
    if (data.title !== undefined) item.title = data.title.trim();
    if (data.contentType !== undefined) item.contentType = data.contentType;
    if (data.visitDate !== undefined) item.visitDate = data.visitDate;
    if (data.pipelineStage !== undefined) item.pipelineStage = data.pipelineStage;
    if (data.rawFootageUrl !== undefined) item.rawFootageUrl = normalizeHttpsUrl(data.rawFootageUrl);
    if (data.editedVideoUrl !== undefined) item.editedVideoUrl = normalizeHttpsUrl(data.editedVideoUrl);
    if (data.videographerId !== undefined) item.videographerId = data.videographerId;
    if (data.editorId !== undefined) item.editorId = data.editorId;
    item.updatedAt = new Date();
    return item;
  }
  throw new Error('Item konten tidak ditemukan.');
}

export async function deleteContentRecord(id: string) {
  if (isDatabaseConfigured() && db) {
    try {
      await db.delete(contents).where(eq(contents.id, id));
      return { success: true };
    } catch (error) {
      console.warn('Database query failed in deleteContentRecord, using memory store:', error);
    }
  }

  const idx = memoryContents.findIndex((c) => c.id === id);
  if (idx !== -1) {
    memoryContents.splice(idx, 1);
  }
  return { success: true };
}

export async function createFeedbackRecord(data: {
  contentId: string;
  authorId?: string | null;
  authorName: string;
  authorRole: string;
  videoTimestamp?: string | null;
  commentText: string;
}) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .insert(feedbacks)
        .values({
          contentId: data.contentId,
          authorId: data.authorId || null,
          authorName: data.authorName,
          authorRole: data.authorRole,
          videoTimestamp: normalizeTimestamp(data.videoTimestamp),
          commentText: data.commentText.trim(),
          isResolved: false,
        })
        .returning();
      return result[0];
    } catch (error) {
      console.warn('Database query failed in createFeedbackRecord, using memory store:', error);
    }
  }

  const newFeedback: MemoryFeedback = {
    id: generateUuid(),
    contentId: data.contentId,
    authorId: data.authorId || null,
    authorName: data.authorName,
    authorRole: data.authorRole,
    videoTimestamp: normalizeTimestamp(data.videoTimestamp),
    commentText: data.commentText.trim(),
    isResolved: false,
    createdAt: new Date(),
  };
  memoryFeedbacks.push(newFeedback);
  return newFeedback;
}

export async function toggleFeedbackResolvedRecord(id: string, isResolved: boolean) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .update(feedbacks)
        .set({ isResolved })
        .where(eq(feedbacks.id, id))
        .returning();
      if (result.length > 0) return result[0];
    } catch (error) {
      console.warn('Database query failed in toggleFeedbackResolvedRecord, using memory store:', error);
    }
  }

  const fb = memoryFeedbacks.find((f) => f.id === id);
  if (fb) {
    fb.isResolved = isResolved;
    return fb;
  }
  throw new Error('Catatan revisi tidak ditemukan.');
}

export async function deleteFeedbackRecord(id: string) {
  if (isDatabaseConfigured() && db) {
    try {
      await db.delete(feedbacks).where(eq(feedbacks.id, id));
      return { success: true };
    } catch (error) {
      console.warn('Database query failed in deleteFeedbackRecord, using memory store:', error);
    }
  }

  const idx = memoryFeedbacks.findIndex((f) => f.id === id);
  if (idx !== -1) {
    memoryFeedbacks.splice(idx, 1);
  }
  return { success: true };
}

export async function createAssetRecord(data: {
  assetName: string;
  category: string;
  description?: string;
  driveUrl: string;
}) {
  if (isDatabaseConfigured() && db) {
    try {
      const result = await db
        .insert(assets)
        .values({
          assetName: data.assetName.trim(),
          category: data.category,
          description: (data.description || '').trim(),
          driveUrl: normalizeHttpsUrl(data.driveUrl),
        })
        .returning();
      return result[0];
    } catch (error) {
      console.warn('Database query failed in createAssetRecord, using memory store:', error);
    }
  }

  const newAsset: MemoryAsset = {
    id: generateUuid(),
    assetName: data.assetName.trim(),
    category: data.category,
    description: (data.description || '').trim(),
    driveUrl: normalizeHttpsUrl(data.driveUrl),
    createdAt: new Date(),
  };
  memoryAssets.unshift(newAsset);
  return newAsset;
}

export async function deleteAssetRecord(id: string) {
  if (isDatabaseConfigured() && db) {
    try {
      await db.delete(assets).where(eq(assets.id, id));
      return { success: true };
    } catch (error) {
      console.warn('Database query failed in deleteAssetRecord, using memory store:', error);
    }
  }

  const idx = memoryAssets.findIndex((a) => a.id === id);
  if (idx !== -1) {
    memoryAssets.splice(idx, 1);
  }
  return { success: true };
}
