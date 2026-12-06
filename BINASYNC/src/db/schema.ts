import { relations } from 'drizzle-orm';
import { boolean, integer, pgTable, serial, text, timestamp, uuid } from 'drizzle-orm/pg-core';

// Tabel users untuk sinkronisasi Firebase Auth UID ke PostgreSQL
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// 1. Tabel Profil Pengguna (Videographer, Editor, Manager)
export const profiles = pgTable('profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').unique(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull().default('binasync2026'),
  fullName: text('full_name').notNull(),
  role: text('role').notNull(), // 'Videographer' | 'Editor' | 'Manager'
  whatsappNumber: text('whatsapp_number').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// 2. Tabel Proyek Rumah
export const projects = pgTable('projects', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectName: text('project_name').notNull(),
  location: text('location').notNull(),
  projectStatus: text('project_status').notNull().default('Active'), // 'Active' | 'Completed'
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// 3. Tabel Item Konten per Proyek Rumah
export const contents = pgTable('contents', {
  id: uuid('id').defaultRandom().primaryKey(),
  projectId: uuid('project_id')
    .references(() => projects.id, { onDelete: 'cascade' })
    .notNull(),
  title: text('title').notNull(),
  contentType: text('content_type').notNull(), // 'Reels' | 'TikTok' | 'YouTube Shorts' | 'YouTube Long-form'
  visitDate: text('visit_date').notNull(), // YYYY-MM-DD
  pipelineStage: integer('pipeline_stage').notNull().default(1), // 1..6
  rawFootageUrl: text('raw_footage_url').notNull().default(''),
  editedVideoUrl: text('edited_video_url').notNull().default(''),
  videographerId: uuid('videographer_id').references(() => profiles.id, { onDelete: 'set null' }),
  editorId: uuid('editor_id').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
});

// 4. Tabel Catatan Asistensi & Revisi (Hybrid Timestamp)
export const feedbacks = pgTable('feedbacks', {
  id: uuid('id').defaultRandom().primaryKey(),
  contentId: uuid('content_id')
    .references(() => contents.id, { onDelete: 'cascade' })
    .notNull(),
  authorId: uuid('author_id').references(() => profiles.id, { onDelete: 'set null' }),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull(),
  videoTimestamp: text('video_timestamp'), // Opsional, format "MM:SS" atau null
  commentText: text('comment_text').notNull(),
  isResolved: boolean('is_resolved').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// 5. Tabel Global Asset Library (B-Roll)
export const assets = pgTable('assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  assetName: text('asset_name').notNull(),
  category: text('category').notNull(), // 'Drone Kawasan' | 'Detail Material' | 'Template Grafis & Bumper' | 'Musik & SFX'
  description: text('description').notNull().default(''),
  driveUrl: text('drive_url').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

// Relations
export const projectsRelations = relations(projects, ({ many }) => ({
  contents: many(contents),
}));

export const contentsRelations = relations(contents, ({ one, many }) => ({
  project: one(projects, {
    fields: [contents.projectId],
    references: [projects.id],
  }),
  videographer: one(profiles, {
    fields: [contents.videographerId],
    references: [profiles.id],
  }),
  editor: one(profiles, {
    fields: [contents.editorId],
    references: [profiles.id],
  }),
  feedbacks: many(feedbacks),
}));

export const feedbacksRelations = relations(feedbacks, ({ one }) => ({
  content: one(contents, {
    fields: [feedbacks.contentId],
    references: [contents.id],
  }),
  author: one(profiles, {
    fields: [feedbacks.authorId],
    references: [profiles.id],
  }),
}));
