import { UserRole, ContentType, AssetCategory } from './utils/pipelineRules';

export interface Profile {
  id: string;
  uid?: string | null;
  email: string;
  fullName: string;
  role: UserRole;
  whatsappNumber: string;
}

export interface Project {
  id: string;
  projectName: string;
  location: string;
  projectStatus: 'Active' | 'Completed';
  createdAt?: string;
  updatedAt?: string;
}

export interface FeedbackItem {
  id: string;
  contentId: string;
  authorId?: string | null;
  authorName: string;
  authorRole: UserRole | string;
  videoTimestamp: string | null;
  commentText: string;
  isResolved: boolean;
  createdAt?: string;
}

export interface ContentItem {
  id: string;
  projectId: string;
  title: string;
  contentType: ContentType;
  visitDate: string;
  pipelineStage: number;
  rawFootageUrl: string;
  editedVideoUrl: string;
  videographerId?: string | null;
  editorId?: string | null;
  videographer?: Profile | null;
  editor?: Profile | null;
  feedbacks: FeedbackItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface AssetItem {
  id: string;
  assetName: string;
  category: AssetCategory;
  description: string;
  driveUrl: string;
  createdAt?: string;
}

export type ActiveNavTab = 'projects' | 'my-tasks' | 'assets';
