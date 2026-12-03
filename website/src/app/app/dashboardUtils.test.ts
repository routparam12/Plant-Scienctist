import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRecentActivity,
  derivePlantStatus,
  formatDisplayDate,
  getTimeBasedGreeting,
  resolveMediaProxyUrl,
} from './dashboardUtils';
import type { DiagnosticResultResponse, UserCropResponse } from '@/lib/types';

test('getTimeBasedGreeting returns accurate morning, afternoon, and evening labels', () => {
  assert.equal(getTimeBasedGreeting(new Date(2026, 5, 1, 8, 30)), 'Good morning');
  assert.equal(getTimeBasedGreeting(new Date(2026, 5, 1, 13, 0)), 'Good afternoon');
  assert.equal(getTimeBasedGreeting(new Date(2026, 5, 1, 19, 15)), 'Good evening');
});

test('formatDisplayDate handles valid ISO dates and invalid/missing inputs safely', () => {
  assert.equal(formatDisplayDate('2026-08-14T10:30:00Z'), 'Aug 14, 2026');
  assert.equal(formatDisplayDate(null), '—');
  assert.equal(formatDisplayDate('not-a-date'), '—');
});

test('resolveMediaProxyUrl routes safe relative media paths through proxy and blocks traversal', () => {
  assert.equal(
    resolveMediaProxyUrl('user-1/leaf photo.jpg', null),
    '/api/proxy/media/user-1/leaf%20photo.jpg'
  );
  assert.equal(
    resolveMediaProxyUrl(null, '/v1/media/user-1/diag.png'),
    '/api/proxy/media/user-1/diag.png'
  );
  assert.equal(resolveMediaProxyUrl('../etc/passwd', null), null);
  assert.equal(resolveMediaProxyUrl(null, 'javascript:alert(1)'), null);
  assert.equal(
    resolveMediaProxyUrl(null, 'https://storage.example.com/specimen.jpg'),
    'https://storage.example.com/specimen.jpg'
  );
});

test('derivePlantStatus prioritizes unresolved latest_issue then stage then status', () => {
  const baseCrop: UserCropResponse = {
    id: 'c1',
    user_id: 'u1',
    name: 'Tomato',
    status: 'active',
    source: 'manual',
    stage_key: 'vegetative_growth',
  };
  assert.deepEqual(derivePlantStatus(baseCrop), {
    label: 'Vegetative growth',
    tone: 'accent',
  });
  assert.deepEqual(
    derivePlantStatus({
      ...baseCrop,
      latest_issue: { disease_name: 'Early Blight', resolved: false },
    }),
    { label: 'Needs attention', tone: 'attention' }
  );
});

test('buildRecentActivity merges and sorts real diagnoses and crops newest-first with no fabricated entries', () => {
  assert.deepEqual(buildRecentActivity([], []), []);

  const diagnoses: DiagnosticResultResponse[] = [
    {
      id: 'd1',
      disease_name: 'Early Blight',
      crop: 'Tomato',
      severity: 'moderate',
      resolved: false,
      image_path: 'u1/leaf.jpg',
      created_at: '2026-10-05T12:00:00Z',
    },
  ];
  const crops: UserCropResponse[] = [
    {
      id: 'c1',
      user_id: 'u1',
      name: 'Bread Wheat',
      variety: 'HD-2967',
      category: 'Cereal',
      status: 'active',
      source: 'manual',
      created_at: '2026-10-01T09:00:00Z',
    },
  ];

  const items = buildRecentActivity(diagnoses, crops, 6);
  assert.equal(items.length, 2);
  assert.equal(items[0].kind, 'diagnosis');
  assert.equal(items[0].title, 'Early Blight');
  assert.equal(items[0].statusTone, 'attention');
  assert.equal(items[0].thumbnailUrl, '/api/proxy/media/u1/leaf.jpg');
  assert.equal(items[1].kind, 'plant');
  assert.equal(items[1].title, 'Bread Wheat (HD-2967)');
});
