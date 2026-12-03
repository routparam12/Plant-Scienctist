export {
  BOTANICAL_CATEGORIES,
  EDITORIAL_BOTANICAL_PLANTS,
  FUTURE_PLANT_ID_ADAPTER,
  HERO_LEAF_HOTSPOTS,
  type LeafAnatomyHotspot,
  type PlantIdentificationAdapter,
} from './botanicalData';

/**
 * Modular interface for future external botanical plant-identification providers.
 * The current backend exposes a Master Crops Catalog (/v1/crops/catalog) and
 * crop pathology diagnostics (/v1/diagnoses) rather than a general flora ID database.
 */
export interface PlantIdentificationProvider {
  readonly id: string;
  readonly displayName: string;
  readonly isConfigured: boolean;
  identifySpecimen?: (imageFile: File) => Promise<{
    scientificName: string;
    commonName: string;
    confidence: number;
  }>;
}

export const FUTURE_PLANT_ID_PROVIDER: PlantIdentificationProvider = {
  id: 'external-flora-id-slot',
  displayName: 'General Botanical Species Identifier',
  isConfigured: false,
};
