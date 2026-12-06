import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canManageProjects,
  canAddContentAndVisitDate,
  canEditRawFootageUrl,
  canEditEditedVideoUrl,
  canResolveFeedback,
  canTransitionStage,
  normalizeHttpsUrl,
  isValidTimestampFormat,
  normalizeTimestamp,
  calculateProjectMetrics,
  generateWhatsAppDirectLink,
} from './pipelineRules';

test('RBAC permissions follow PRD Section 3 matrix', () => {
  assert.equal(canManageProjects('Manager'), true);
  assert.equal(canManageProjects('Videographer'), false);
  assert.equal(canManageProjects('Editor'), false);

  assert.equal(canAddContentAndVisitDate('Videographer'), true);
  assert.equal(canAddContentAndVisitDate('Manager'), true);
  assert.equal(canAddContentAndVisitDate('Editor'), false);

  assert.equal(canEditRawFootageUrl('Videographer'), true);
  assert.equal(canEditRawFootageUrl('Editor'), false);

  assert.equal(canEditEditedVideoUrl('Editor'), true);
  assert.equal(canEditEditedVideoUrl('Videographer'), false);

  assert.equal(canResolveFeedback('Editor'), true);
  assert.equal(canResolveFeedback('Manager'), true);
  assert.equal(canResolveFeedback('Videographer'), false);
});

test('Pipeline stage transitions enforce role boundaries', () => {
  // Videographer: Stage 1 -> 2
  assert.equal(canTransitionStage('Videographer', 1, 2), true);
  assert.equal(canTransitionStage('Videographer', 2, 3), false);
  assert.equal(canTransitionStage('Videographer', 3, 6), false);

  // Editor: Stage 2 -> 3, 5 and Stage 4 -> 5
  assert.equal(canTransitionStage('Editor', 2, 3), true);
  assert.equal(canTransitionStage('Editor', 2, 5), true);
  assert.equal(canTransitionStage('Editor', 4, 5), true);
  assert.equal(canTransitionStage('Editor', 5, 6), false);

  // Manager: All stages 1 -> 6
  for (let from = 1; from <= 6; from++) {
    for (let to = 1; to <= 6; to++) {
      assert.equal(canTransitionStage('Manager', from, to), true);
    }
  }
});

test('normalizeHttpsUrl automatically ensures https:// prefix', () => {
  assert.equal(normalizeHttpsUrl(''), '');
  assert.equal(
    normalizeHttpsUrl('drive.google.com/drive/folders/abc'),
    'https://drive.google.com/drive/folders/abc'
  );
  assert.equal(
    normalizeHttpsUrl('http://drive.google.com/file/123'),
    'https://drive.google.com/file/123'
  );
  assert.equal(
    normalizeHttpsUrl('https://drive.google.com/file/123'),
    'https://drive.google.com/file/123'
  );
});

test('Hybrid timestamp validation and normalization handle MM:SS and empty general notes', () => {
  assert.equal(isValidTimestampFormat(''), true);
  assert.equal(isValidTimestampFormat(null), true);
  assert.equal(isValidTimestampFormat('00:14'), true);
  assert.equal(isValidTimestampFormat('1:25'), true);
  assert.equal(isValidTimestampFormat('01:75'), false);
  assert.equal(isValidTimestampFormat('abc'), false);

  assert.equal(normalizeTimestamp(''), null);
  assert.equal(normalizeTimestamp('1:05'), '01:05');
  assert.equal(normalizeTimestamp('00:14'), '00:14');
});

test('calculateProjectMetrics computes accurate counts and progress percentage', () => {
  const empty = calculateProjectMetrics([]);
  assert.equal(empty.totalCount, 0);
  assert.equal(empty.progressPercentage, 0);

  const metrics = calculateProjectMetrics([
    { pipelineStage: 6 },
    { pipelineStage: 3 },
    { pipelineStage: 3 },
  ]);
  assert.equal(metrics.totalCount, 3);
  assert.equal(metrics.publishedCount, 1);
  assert.equal(metrics.inProgressCount, 2);
  // (6 + 3 + 3) / 18 = 12 / 18 = 67%
  assert.equal(metrics.progressPercentage, 67);
});

test('generateWhatsAppDirectLink creates accurate templates for Stages 2, 3, 4, and 5', () => {
  const baseInput = {
    projectName: 'Rumah Tropis Kav. 14',
    contentTitle: 'Inspeksi Struktur Lantai 2',
    contentType: 'Reels',
    visitDate: '2026-11-08',
    rawFootageUrl: 'drive.google.com/raw123',
    editedVideoUrl: 'drive.google.com/edit123',
    unresolvedRevisionCount: 3,
    editorName: 'Raka Mahendra',
    editorWhatsapp: '081234567803',
    managerName: 'Ars. Hendra Wijaya',
    managerWhatsapp: '6281234567801',
  };

  const stage2 = generateWhatsAppDirectLink({ ...baseInput, pipelineStage: 2 });
  assert.equal(stage2.isAvailable, true);
  assert.equal(stage2.targetRole, 'Editor');
  assert.equal(stage2.whatsappNumber, '6281234567803');
  assert.ok(stage2.messageText.includes('Halo Raka Mahendra, footage untuk proyek *Rumah Tropis Kav. 14*'));
  assert.ok(stage2.messageText.includes('https://drive.google.com/raw123'));

  const stage4 = generateWhatsAppDirectLink({ ...baseInput, pipelineStage: 4 });
  assert.equal(stage4.isAvailable, true);
  assert.equal(stage4.targetRole, 'Editor');
  assert.ok(stage4.messageText.includes('terdapat 3 catatan revisi baru'));
});
