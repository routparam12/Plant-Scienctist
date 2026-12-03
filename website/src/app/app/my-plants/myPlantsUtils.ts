import type { UserCropResponse } from '@/lib/types';
import { derivePlantStatus } from '../dashboardUtils';

export type PlantSortKey = 'newest' | 'name';

export function extractPlantFilterOptions(crops: UserCropResponse[]): string[] {
  const set = new Set<string>();
  for (const crop of crops) {
    if (crop.category && crop.category.trim()) {
      set.add(crop.category.trim());
    } else {
      set.add(derivePlantStatus(crop).label);
    }
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b));
}

export function filterAndSortPlants(
  crops: UserCropResponse[],
  options: { query: string; filter: string; sort: PlantSortKey }
): UserCropResponse[] {
  const q = options.query.trim().toLowerCase();
  const filter = options.filter;

  const filtered = crops.filter((crop) => {
    if (filter && filter !== 'All') {
      const cat = crop.category?.trim() || '';
      const statusLabel = derivePlantStatus(crop).label;
      if (cat !== filter && statusLabel !== filter) {
        return false;
      }
    }

    if (!q) return true;
    return (
      crop.name.toLowerCase().includes(q) ||
      (crop.variety || '').toLowerCase().includes(q) ||
      (crop.category || '').toLowerCase().includes(q) ||
      (crop.notes || '').toLowerCase().includes(q)
    );
  });

  return [...filtered].sort((a, b) => {
    if (options.sort === 'name') {
      return a.name.localeCompare(b.name);
    }
    const tsA = Date.parse(a.created_at || a.planted_date || '') || 0;
    const tsB = Date.parse(b.created_at || b.planted_date || '') || 0;
    return tsB - tsA;
  });
}
