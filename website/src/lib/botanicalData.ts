import type { EditorialPlantEntry } from './types';

export const EDITORIAL_BOTANICAL_PLANTS: EditorialPlantEntry[] = [
  {
    id: 'solanum-lycopersicum',
    commonName: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    family: 'Solanaceae',
    category: 'Solanaceae',
    catalogCropId: 'crop-tomato',
    imageSrc: '/images/explore_tomato_specimen.jpg',
    imageAlt: 'Botanical macro specimen of Solanum lycopersicum compound foliage and green fruit',
    summary:
      'A fruiting solanaceous crop sensitive to foliar moisture and nutrient fluctuations during flowering and fruit set.',
    keyObservations: [
      'Inspect lower compound leaflets for concentric rings or water-soaked margins.',
      'Monitor calyx and flower clusters during rapid vegetative-to-fruiting transitions.',
      'Observe interveinal yellowing on mature leaves for early nutrient imbalance cues.',
    ],
    typicalCycleDays: 110,
    seasonNote: 'Kharif & Rabi cultivation',
    sourceLabel: 'Editorial Botanical Reference',
  },
  {
    id: 'triticum-aestivum',
    commonName: 'Bread Wheat',
    scientificName: 'Triticum aestivum',
    family: 'Poaceae',
    category: 'Cereals & Grains',
    catalogCropId: 'crop-wheat',
    imageSrc: '/images/explore_wheat_specimen.jpg',
    imageAlt: 'Botanical studio specimen of Triticum aestivum wheat spikes and slender leaf blades',
    summary:
      'A cool-season cereal grass where flag-leaf health directly governs grain filling and final spikelet density.',
    keyObservations: [
      'Examine upper flag leaves for linear rust pustules or chlorotic striping.',
      'Check leaf sheaths near the crown during tillering and stem elongation.',
      'Track moisture balance across heading and milk-dough stages.',
    ],
    typicalCycleDays: 120,
    seasonNote: 'Rabi winter cereal',
    sourceLabel: 'Editorial Botanical Reference',
  },
  {
    id: 'oryza-sativa',
    commonName: 'Paddy Rice',
    scientificName: 'Oryza sativa',
    family: 'Poaceae',
    category: 'Cereals & Grains',
    catalogCropId: 'crop-paddy',
    imageSrc: '/images/explore_paddy_specimen.jpg',
    imageAlt: 'Botanical macro photograph of Oryza sativa rice blades and developing panicle',
    summary:
      'A semi-aquatic cereal whose narrow leaf blades and emerging panicles respond sharply to humidity and canopy airflow.',
    keyObservations: [
      'Check leaf blades for spindle-shaped lesions with pale centers and dark borders.',
      'Inspect panicle necks at booting and heading for discoloration.',
      'Assess lower culm sheaths above waterline for irregular moisture lesions.',
    ],
    typicalCycleDays: 140,
    seasonNote: 'Kharif monsoon staple',
    sourceLabel: 'Editorial Botanical Reference',
  },
  {
    id: 'capsicum-annuum',
    commonName: 'Chilli Pepper',
    scientificName: 'Capsicum annuum',
    family: 'Solanaceae',
    category: 'Spices & Alliums',
    catalogCropId: 'crop-chilli',
    imageSrc: '/images/explore_chilli_specimen.jpg',
    imageAlt: 'Botanical specimen of Capsicum annuum stem with glossy leaves, white blossom, and green pods',
    summary:
      'A perennial-habit spice crop cultivated annually; young shoots and blossoms are primary indicators of canopy stress.',
    keyObservations: [
      'Examine apical leaves for upward or downward curling along the midrib.',
      'Check undersides of glossy leaves for fine stippling or sap-feeding insects.',
      'Inspect developing fruit shoulders for sunken spots during humid spells.',
    ],
    typicalCycleDays: 150,
    seasonNote: 'Multi-season warm crop',
    sourceLabel: 'Editorial Botanical Reference',
  },
];

export const BOTANICAL_CATEGORIES = [
  'All',
  'Solanaceae',
  'Cereals & Grains',
  'Spices & Alliums',
] as const;

export interface LeafAnatomyHotspot {
  id: 'apex' | 'veins' | 'lamina' | 'petiole';
  label: string;
  region: string;
  diagnosticNote: string;
  dotX: number;
  dotY: number;
  labelX: number;
  labelY: number;
}

export const HERO_LEAF_HOTSPOTS: LeafAnatomyHotspot[] = [
  {
    id: 'apex',
    label: 'Apex',
    region: 'Leaf tip margin',
    diagnosticNote:
      'Tip scorching, curling, or early necrosis reveals moisture stress, salinity, or potassium depletion.',
    dotX: 16,
    dotY: 50,
    labelX: 18,
    labelY: 16,
  },
  {
    id: 'veins',
    label: 'Veins',
    region: 'Vascular architecture',
    diagnosticNote:
      'Contrast between green veins and pale interveinal tissue distinguishes micronutrient chlorosis from mottling.',
    dotX: 54,
    dotY: 39,
    labelX: 74,
    labelY: 15,
  },
  {
    id: 'lamina',
    label: 'Lamina',
    region: 'Photosynthetic blade',
    diagnosticNote:
      'Lesion halos, powdery colonies, and necrotic spots on the blade guide specimen pathology analysis.',
    dotX: 43,
    dotY: 56,
    labelX: 22,
    labelY: 83,
  },
  {
    id: 'petiole',
    label: 'Petiole',
    region: 'Stem attachment',
    diagnosticNote:
      'Petiole turgor and vascular discoloration at the attachment node point to systemic wilt or root stress.',
    dotX: 76,
    dotY: 50,
    labelX: 72,
    labelY: 84,
  },
];

export interface PlantIdentificationAdapter {
  readonly id: string;
  readonly displayName: string;
  readonly isConfigured: boolean;
}

export const FUTURE_PLANT_ID_ADAPTER: PlantIdentificationAdapter = {
  id: 'external-flora-id-slot',
  displayName: 'General Botanical Species Identifier',
  isConfigured: false,
};
