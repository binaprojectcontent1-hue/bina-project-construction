export type UserRole = 'Videographer' | 'Editor' | 'Manager';

export type ContentType = 'Reels' | 'TikTok' | 'YouTube Shorts' | 'YouTube Long-form';

export type AssetCategory =
  | 'Drone Kawasan'
  | 'Detail Material'
  | 'Template Grafis & Bumper'
  | 'Musik & SFX';

export interface StageDefinition {
  stage: number;
  label: string;
  shortLabel: string;
  description: string;
  accentType: 'brand' | 'amber' | 'teal' | 'neutral';
}

export const PIPELINE_STAGES: StageDefinition[] = [
  {
    stage: 1,
    label: 'Schedule Shoot',
    shortLabel: 'Schedule',
    description: 'Rencana pengambilan gambar dan jadwal kunjungan lapangan.',
    accentType: 'neutral',
  },
  {
    stage: 2,
    label: 'Footage Uploaded',
    shortLabel: 'Footage',
    description: 'Videographer telah mengunggah tautan folder Google Drive raw footage.',
    accentType: 'brand',
  },
  {
    stage: 3,
    label: 'Asistensi',
    shortLabel: 'Asistensi',
    description: 'Editor telah menempelkan tautan draft video untuk diperiksa Manager.',
    accentType: 'amber',
  },
  {
    stage: 4,
    label: 'Revisi',
    shortLabel: 'Revisi',
    description: 'Manager memberikan daftar catatan revisi untuk diperbaiki Editor.',
    accentType: 'amber',
  },
  {
    stage: 5,
    label: 'Ready to Post',
    shortLabel: 'Ready',
    description: 'Seluruh poin revisi selesai dan video siap dijadwalkan tayang.',
    accentType: 'teal',
  },
  {
    stage: 6,
    label: 'Published',
    shortLabel: 'Published',
    description: 'Konten telah diunggah ke kanal media sosial resmi perusahaan.',
    accentType: 'teal',
  },
];

export const CONTENT_TYPES: ContentType[] = [
  'Reels',
  'TikTok',
  'YouTube Shorts',
  'YouTube Long-form',
];

export const ASSET_CATEGORIES: AssetCategory[] = [
  'Drone Kawasan',
  'Detail Material',
  'Template Grafis & Bumper',
  'Musik & SFX',
];

/**
 * Matriks Hak Akses (PRD Bagian 3)
 */
export function canManageProjects(role: UserRole): boolean {
  return role === 'Manager';
}

export function canAddContentAndVisitDate(role: UserRole): boolean {
  return role === 'Videographer' || role === 'Manager';
}

export function canEditRawFootageUrl(role: UserRole): boolean {
  return role === 'Videographer' || role === 'Manager';
}

export function canEditEditedVideoUrl(role: UserRole): boolean {
  return role === 'Editor' || role === 'Manager';
}

export function canResolveFeedback(role: UserRole): boolean {
  return role === 'Editor' || role === 'Manager';
}

export function canTransitionStage(
  role: UserRole,
  currentStage: number,
  targetStage: number
): boolean {
  if (targetStage < 1 || targetStage > 6) return false;
  if (currentStage === targetStage) return true;

  if (role === 'Manager') {
    return true; // Semua Stage (1 -> 6)
  }

  if (role === 'Videographer') {
    // Stage 1 -> 2
    return (currentStage === 1 && targetStage === 2) || (currentStage === 2 && targetStage === 1);
  }

  if (role === 'Editor') {
    // Stage 2 -> 3, 5 (dan pengiriman ulang dari Stage 4 Revisi -> 3 Asistensi atau 5 Ready to Post)
    const allowedTargets = [3, 5];
    const allowedSources = [2, 3, 4, 5];
    return allowedSources.includes(currentStage) && allowedTargets.includes(targetStage);
  }

  return false;
}

export function getAllowedTargetStages(role: UserRole, currentStage: number): number[] {
  return [1, 2, 3, 4, 5, 6].filter((target) =>
    canTransitionStage(role, currentStage, target)
  );
}

/**
 * Validasi Tautan Otomatis (PRD Bagian 7.3)
 * Memastikan awalan protokol https:// terpasang secara otomatis
 */
export function normalizeHttpsUrl(rawInput: string | null | undefined): string {
  if (!rawInput) return '';
  const trimmed = rawInput.trim();
  if (!trimmed) return '';
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^http:\/\//i.test(trimmed)) {
    return trimmed.replace(/^http:\/\//i, 'https://');
  }
  return `https://${trimmed}`;
}

/**
 * Validasi & Normalisasi Hybrid Timestamp (PRD Bagian 5.4)
 * Format opsional MM:SS (contoh: "00:14" atau "01:25")
 */
export function isValidTimestampFormat(input: string | null | undefined): boolean {
  if (!input || !input.trim()) return true; // Opsional (General Note)
  const trimmed = input.trim();
  return /^\d{1,3}:[0-5]\d$/.test(trimmed);
}

export function normalizeTimestamp(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^(\d{1,3}):([0-5]\d)$/);
  if (!match) {
    return trimmed;
  }
  const minutes = match[1].padStart(2, '0');
  const seconds = match[2];
  return `${minutes}:${seconds}`;
}

/**
 * Kalkulasi Metrik Proyek Rumah (PRD Bagian 5.2)
 */
export interface ProjectMetrics {
  totalCount: number;
  inProgressCount: number;
  publishedCount: number;
  progressPercentage: number;
}

export function calculateProjectMetrics(
  items: Array<{ pipelineStage: number }>
): ProjectMetrics {
  const totalCount = items.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      inProgressCount: 0,
      publishedCount: 0,
      progressPercentage: 0,
    };
  }

  const publishedCount = items.filter((i) => i.pipelineStage === 6).length;
  const inProgressCount = totalCount - publishedCount;

  // Hitung persentase progres dokumentasi berdasarkan bobot tahapan (Stage 1..6)
  const totalStagePoints = items.reduce((acc, item) => {
    const clamped = Math.min(6, Math.max(1, item.pipelineStage));
    return acc + clamped;
  }, 0);
  const maxStagePoints = totalCount * 6;
  const progressPercentage = Math.round((totalStagePoints / maxStagePoints) * 100);

  return {
    totalCount,
    inProgressCount,
    publishedCount,
    progressPercentage,
  };
}

/**
 * Integrasi Pengiriman Pesan WhatsApp Direct (PRD Bagian 5.5)
 */
export interface WhatsAppGeneratorInput {
  pipelineStage: number;
  projectName: string;
  contentTitle: string;
  contentType: string;
  visitDate: string;
  rawFootageUrl: string;
  editedVideoUrl: string;
  unresolvedRevisionCount: number;
  editorName?: string;
  editorWhatsapp?: string;
  managerName?: string;
  managerWhatsapp?: string;
}

export interface WhatsAppGeneratorResult {
  isAvailable: boolean;
  targetRole: 'Editor' | 'Manager' | null;
  recipientName: string;
  whatsappNumber: string;
  buttonLabel: string;
  messageText: string;
  waUrl: string;
}

export function sanitizePhoneForWa(phone: string | undefined): string {
  if (!phone) return '6281234567801';
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits || '6281234567801';
}

export function generateWhatsAppDirectLink(
  input: WhatsAppGeneratorInput
): WhatsAppGeneratorResult {
  const editorName = input.editorName || 'Tim Editor';
  const editorPhone = sanitizePhoneForWa(input.editorWhatsapp || '6281234567803');
  const managerName = input.managerName || 'Manager';
  const managerPhone = sanitizePhoneForWa(input.managerWhatsapp || '6281234567801');

  const safeRawLink = normalizeHttpsUrl(input.rawFootageUrl) || '(Belum dilampirkan)';
  const safeEditLink = normalizeHttpsUrl(input.editedVideoUrl) || '(Belum dilampirkan)';

  if (input.pipelineStage === 2) {
    const messageText = `Halo ${editorName}, footage untuk proyek *${input.projectName}* pada konten *${input.contentTitle}* (${input.contentType} - Kunjungan: ${input.visitDate}) sudah diunggah. Tautan Raw Footage: ${safeRawLink} — Silakan cek di BinaSync.`;
    return {
      isAvailable: true,
      targetRole: 'Editor',
      recipientName: editorName,
      whatsappNumber: editorPhone,
      buttonLabel: 'Kirim WA ke PIC Editor',
      messageText,
      waUrl: `https://wa.me/${editorPhone}?text=${encodeURIComponent(messageText)}`,
    };
  }

  if (input.pipelineStage === 3) {
    const messageText = `Halo ${managerName}, draft editan untuk konten *${input.contentTitle}* pada proyek *${input.projectName}* sudah siap untuk asistensi. Tautan Video: ${safeEditLink} — Mohon periksa dan berikan catatan di BinaSync.`;
    return {
      isAvailable: true,
      targetRole: 'Manager',
      recipientName: managerName,
      whatsappNumber: managerPhone,
      buttonLabel: 'Kirim WA Asistensi ke Manager',
      messageText,
      waUrl: `https://wa.me/${managerPhone}?text=${encodeURIComponent(messageText)}`,
    };
  }

  if (input.pipelineStage === 4) {
    const count = Math.max(1, input.unresolvedRevisionCount);
    const messageText = `Halo ${editorName}, terdapat ${count} catatan revisi baru untuk konten *${input.contentTitle}* pada proyek *${input.projectName}*. Rincian catatan dan timestamp sudah dimasukkan ke BinaSync.`;
    return {
      isAvailable: true,
      targetRole: 'Editor',
      recipientName: editorName,
      whatsappNumber: editorPhone,
      buttonLabel: 'Kirim WA Revisi ke Editor',
      messageText,
      waUrl: `https://wa.me/${editorPhone}?text=${encodeURIComponent(messageText)}`,
    };
  }

  if (input.pipelineStage === 5) {
    const messageText = `Halo ${managerName}, seluruh revisi untuk konten *${input.contentTitle}* (${input.projectName}) telah diselesaikan dan kini berstatus *Ready to Post*. Tautan Video Final: ${safeEditLink}`;
    return {
      isAvailable: true,
      targetRole: 'Manager',
      recipientName: managerName,
      whatsappNumber: managerPhone,
      buttonLabel: 'Kirim WA Ready ke Manager',
      messageText,
      waUrl: `https://wa.me/${managerPhone}?text=${encodeURIComponent(messageText)}`,
    };
  }

  // Fallback untuk Stage 1 (Schedule Shoot) atau Stage 6 (Published)
  const fallbackMessage = `Halo Tim BinaSync, status konten *${input.contentTitle}* pada proyek *${input.projectName}* (Kunjungan: ${input.visitDate}) saat ini berada pada Stage ${input.pipelineStage}.`;
  return {
    isAvailable: false,
    targetRole: null,
    recipientName: managerName,
    whatsappNumber: managerPhone,
    buttonLabel: 'Bagikan Info via WhatsApp',
    messageText: fallbackMessage,
    waUrl: `https://wa.me/${managerPhone}?text=${encodeURIComponent(fallbackMessage)}`,
  };
}
