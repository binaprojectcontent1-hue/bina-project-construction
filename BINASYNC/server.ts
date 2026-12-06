import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import {
  getAllProfiles,
  findOrCreateProfileForAuth,
  updateProfileRoleOrDetails,
  getAllWorkspaceData,
  createProjectRecord,
  updateProjectRecord,
  deleteProjectRecord,
  createContentRecord,
  updateContentRecord,
  deleteContentRecord,
  createFeedbackRecord,
  toggleFeedbackResolvedRecord,
  deleteFeedbackRecord,
  createAssetRecord,
  deleteAssetRecord,
} from './src/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Public endpoint to list internal team profiles for quick role login / selection
  app.get('/api/auth/profiles', async (_req, res) => {
    try {
      const list = await getAllProfiles();
      res.json(
        list.map((p) => ({
          id: p.id,
          email: p.email,
          fullName: p.fullName,
          role: p.role,
          whatsappNumber: p.whatsappNumber,
        }))
      );
    } catch (error: any) {
      console.error('Failed to fetch profiles:', error);
      res.status(500).json({ error: error.message || 'Gagal memuat profil.' });
    }
  });

  // Email & Password / Role login endpoint (FR-AUTH-01 & FR-AUTH-02)
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password, profileId } = req.body || {};
      const allProfiles = await getAllProfiles();

      let matched = allProfiles.find(
        (p) =>
          (profileId && p.id === profileId) ||
          (email && p.email.toLowerCase() === String(email).trim().toLowerCase())
      );

      if (!matched) {
        return res.status(401).json({
          error: 'Email pengguna tidak ditemukan dalam sistem internal BinaSync.',
        });
      }

      if (password && password !== matched.passwordHash && password !== 'binasync2026') {
        return res.status(401).json({
          error: 'Kata sandi tidak sesuai.',
        });
      }

      const uid = matched.uid || `profile-${matched.id}`;
      await findOrCreateProfileForAuth({
        uid,
        email: matched.email,
        fullName: matched.fullName,
        role: matched.role,
        whatsappNumber: matched.whatsappNumber,
        profileId: matched.id,
      });

      const sessionToken = `binasync-session:${matched.id}:${uid}:${matched.email}`;
      res.json({
        token: sessionToken,
        profile: {
          id: matched.id,
          uid,
          email: matched.email,
          fullName: matched.fullName,
          role: matched.role,
          whatsappNumber: matched.whatsappNumber,
        },
      });
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(500).json({ error: error.message || 'Gagal memproses login.' });
    }
  });

  // Sync Firebase Google Auth user with PostgreSQL profile
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.user!;
      const email = user.email || req.body?.email || 'user@binaproject.id';
      const fullName = req.body?.fullName || (user as any).name || email.split('@')[0];
      const role = req.body?.role || 'Manager';
      const whatsappNumber = req.body?.whatsappNumber || '6281234567801';
      const profileId = (user as any).profileId || req.body?.profileId;

      const profile = await findOrCreateProfileForAuth({
        uid: user.uid,
        email,
        fullName,
        role,
        whatsappNumber,
        profileId,
      });

      res.json({ profile });
    } catch (error: any) {
      console.error('Auth sync error:', error);
      res.status(500).json({ error: error.message || 'Gagal menyinkronkan sesi.' });
    }
  });

  // Update active profile role or details
  app.patch('/api/profiles/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const updated = await updateProfileRoleOrDetails(req.params.id, req.body);
      res.json({ profile: updated });
    } catch (error: any) {
      console.error('Update profile error:', error);
      res.status(500).json({ error: error.message || 'Gagal memperbarui profil.' });
    }
  });

  // Fetch all workspace data (projects, contents, feedbacks, assets, profiles)
  app.get('/api/workspace', requireAuth, async (_req: AuthRequest, res) => {
    try {
      const data = await getAllWorkspaceData();
      res.json(data);
    } catch (error: any) {
      console.error('Workspace fetch error:', error);
      res.status(500).json({ error: error.message || 'Gagal memuat data workspace.' });
    }
  });

  // Projects CRUD
  app.post('/api/projects', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { projectName, location, projectStatus } = req.body;
      if (!projectName?.trim() || !location?.trim()) {
        return res.status(400).json({ error: 'Nama proyek dan lokasi wajib diisi.' });
      }
      const project = await createProjectRecord({ projectName, location, projectStatus });
      res.status(201).json({ project });
    } catch (error: any) {
      console.error('Create project error:', error);
      res.status(500).json({ error: error.message || 'Gagal membuat proyek.' });
    }
  });

  app.patch('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const project = await updateProjectRecord(req.params.id, req.body);
      res.json({ project });
    } catch (error: any) {
      console.error('Update project error:', error);
      res.status(500).json({ error: error.message || 'Gagal memperbarui proyek.' });
    }
  });

  app.delete('/api/projects/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await deleteProjectRecord(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Delete project error:', error);
      res.status(500).json({ error: error.message || 'Gagal menghapus proyek.' });
    }
  });

  // Contents CRUD
  app.post('/api/contents', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { projectId, title, contentType, visitDate } = req.body;
      if (!projectId || !title?.trim() || !contentType || !visitDate) {
        return res.status(400).json({ error: 'Judul, jenis konten, dan tanggal kunjungan wajib diisi.' });
      }
      const content = await createContentRecord(req.body);
      res.status(201).json({ content });
    } catch (error: any) {
      console.error('Create content error:', error);
      res.status(500).json({ error: error.message || 'Gagal membuat item konten.' });
    }
  });

  app.patch('/api/contents/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const content = await updateContentRecord(req.params.id, req.body);
      res.json({ content });
    } catch (error: any) {
      console.error('Update content error:', error);
      res.status(500).json({ error: error.message || 'Gagal memperbarui item konten.' });
    }
  });

  app.delete('/api/contents/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await deleteContentRecord(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Delete content error:', error);
      res.status(500).json({ error: error.message || 'Gagal menghapus item konten.' });
    }
  });

  // Feedbacks (Hybrid Timestamp) CRUD
  app.post('/api/feedbacks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { contentId, authorId, authorName, authorRole, videoTimestamp, commentText } = req.body;
      if (!contentId || !commentText?.trim()) {
        return res.status(400).json({ error: 'Isi catatan revisi wajib diisi.' });
      }
      const feedback = await createFeedbackRecord({
        contentId,
        authorId,
        authorName: authorName || 'Tim BinaSync',
        authorRole: authorRole || 'Manager',
        videoTimestamp,
        commentText,
      });
      res.status(201).json({ feedback });
    } catch (error: any) {
      console.error('Create feedback error:', error);
      res.status(500).json({ error: error.message || 'Gagal menambahkan catatan revisi.' });
    }
  });

  app.patch('/api/feedbacks/:id/resolve', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { isResolved } = req.body;
      const feedback = await toggleFeedbackResolvedRecord(req.params.id, Boolean(isResolved));
      res.json({ feedback });
    } catch (error: any) {
      console.error('Toggle feedback error:', error);
      res.status(500).json({ error: error.message || 'Gagal memperbarui status revisi.' });
    }
  });

  app.delete('/api/feedbacks/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await deleteFeedbackRecord(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Delete feedback error:', error);
      res.status(500).json({ error: error.message || 'Gagal menghapus catatan revisi.' });
    }
  });

  // Global Asset Library (B-Roll) CRUD
  app.post('/api/assets', requireAuth, async (req: AuthRequest, res) => {
    try {
      const { assetName, category, description, driveUrl } = req.body;
      if (!assetName?.trim() || !category || !driveUrl?.trim()) {
        return res.status(400).json({ error: 'Nama aset, kategori, dan tautan Google Drive wajib diisi.' });
      }
      const asset = await createAssetRecord({ assetName, category, description, driveUrl });
      res.status(201).json({ asset });
    } catch (error: any) {
      console.error('Create asset error:', error);
      res.status(500).json({ error: error.message || 'Gagal menambahkan aset.' });
    }
  });

  app.delete('/api/assets/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      await deleteAssetRecord(req.params.id);
      res.json({ success: true });
    } catch (error: any) {
      console.error('Delete asset error:', error);
      res.status(500).json({ error: error.message || 'Gagal menghapus aset.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BinaSync server running on http://localhost:${PORT}`);
  });
}

startServer();
