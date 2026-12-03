import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPlantFilterOptions, filterAndSortPlants } from './myPlantsUtils';
import type { UserCropResponse } from '@/lib/types';

const SAMPLE_CROPS: UserCropResponse[] = [
  {
    id: 'c-1',
    user_id: 'u-1',
    name: 'Tomato',
    variety: 'Abhinav',
    category: 'Vegetable',
    status: 'active',
    source: 'manual',
    created_at: '2026-09-10T10:00:00Z',
  },
  {
    id: 'c-2',
    user_id: 'u-1',
    name: 'Bread Wheat',
    category: 'Cereal',
    status: 'active',
    source: 'manual',
    created_at: '2026-10-02T10:00:00Z',
  },
  {
    id: 'c-3',
    user_id: 'u-1',
    name: 'Chilli',
    category: 'Vegetable',
    status: 'active',
    source: 'diagnosis',
    notes: 'Noticed mild leaf curl',
    created_at: '2026-09-20T10:00:00Z',
  },
];

test('extractPlantFilterOptions derives unique sorted real categories', () => {
  assert.deepEqual(extractPlantFilterOptions(SAMPLE_CROPS), ['Cereal', 'Vegetable']);
  assert.deepEqual(extractPlantFilterOptions([]), []);
});

test('filterAndSortPlants filters by query and category and sorts by newest or name', () => {
  const newest = filterAndSortPlants(SAMPLE_CROPS, { query: '', filter: 'All', sort: 'newest' });
  assert.deepEqual(
    newest.map((c) => c.id),
    ['c-2', 'c-3', 'c-1']
  );

  const byName = filterAndSortPlants(SAMPLE_CROPS, { query: '', filter: 'All', sort: 'name' });
  assert.deepEqual(
    byName.map((c) => c.name),
    ['Bread Wheat', 'Chilli', 'Tomato']
  );

  const vegOnly = filterAndSortPlants(SAMPLE_CROPS, {
    query: 'curl',
    filter: 'Vegetable',
    sort: 'newest',
  });
  assert.deepEqual(
    vegOnly.map((c) => c.id),
    ['c-3']
  );
});
