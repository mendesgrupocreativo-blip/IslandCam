import { GENERATED_LUTS } from '@/constants/generatedLuts';
import { AdjustmentKey, Preset, PresetHslSeed } from '@/types/editor';

type AdjustmentSeed = Partial<Record<AdjustmentKey, number>>;

type GeneratedPresetConfig = {
  previewTone: string;
  adjustmentSeed: AdjustmentSeed;
  hslSeed?: PresetHslSeed;
  isPremium?: boolean;
  defaultIntensity?: number;
  seedIntensityBoost?: number;
  lutIntensityBoost?: number;
  grainBoost?: number;
};

const ISLAND_CORE_PRESETS: Preset[] = [
  {
    id: 'playa-el-agua',
    name: 'PLAYA EL AGUA',
    lutId: 'identity',
    defaultIntensity: 7,
    previewTone: '#8FA19A',
    adjustmentSeed: {
      contrast: 6,
      vignette: 8,
      grain: 100
    },
    hslSeed: {
      aqua: { hue: -36, saturation: -72, luminance: -18 },
      blue: { hue: -58, saturation: -90, luminance: -26 }
    },
    seedIntensityBoost: 2.25,
    lutIntensityBoost: 1.5
  },
  {
    id: 'atardecer-margarita',
    name: 'ATARDECER MARGARITA',
    lutId: 'atardecer-margarita',
    previewTone: '#D7B190',
    adjustmentSeed: { exposure: 4, contrast: 12, temperature: 16 }
  },
  {
    id: 'coco-sunset',
    name: 'COCO SUNSET',
    lutId: 'coco-sunset',
    previewTone: '#E4C2A9',
    adjustmentSeed: { contrast: -10, shadows: 24, saturation: -8, temperature: 24, grain: 18, haze: 6 }
  },
  {
    id: 'porlamar',
    name: 'PORLAMAR',
    lutId: 'porlamar',
    previewTone: '#D9D3C6',
    adjustmentSeed: { contrast: 14, sharpness: 10, saturation: -6 }
  },
  {
    id: 'la-asuncion',
    name: 'LA ASUNCIÓN',
    lutId: 'la-asuncion',
    previewTone: '#CFC9BE',
    adjustmentSeed: {
      exposure: -6,
      contrast: 18,
      shadows: -12,
      highlights: -30,
      saturation: -35,
      temperature: 24,
      vignette: 20,
      grain: 100
    }
  },
  {
    id: 'bienmesabe',
    name: 'BIENMESABE',
    lutId: 'bienmesabe',
    previewTone: '#E0C28A',
    adjustmentSeed: { temperature: 18, saturation: 10, vignette: 10, grain: 24 },
    isPremium: true
  },
  {
    id: 'guacuco',
    name: 'GUACUCO',
    lutId: 'guacuco',
    previewTone: '#CEDBDD',
    adjustmentSeed: { haze: 10, shadows: 7, saturation: -4 },
    isPremium: true
  },
  {
    id: 'tamarindo',
    name: 'TAMARINDO',
    lutId: 'tamarindo',
    previewTone: '#CBAE8D',
    adjustmentSeed: { grain: 40, vignette: 20, contrast: 10 },
    isPremium: true
  }
];

const GENERATED_PRESET_CONFIG: Record<string, GeneratedPresetConfig> = {
  sedona: {
    previewTone: '#D8B58D',
    adjustmentSeed: { exposure: 6, contrast: 10, temperature: 12, saturation: 6, grain: 28 },
    isPremium: true
  },
  'teal-and-orange': {
    previewTone: '#D3A777',
    adjustmentSeed: {
      contrast: 10,
      temperature: 25,
      highlights: 15,
      saturation: -5,
      shadows: 14,
      haze: 6
    },
    hslSeed: {
      red: { hue: -6, saturation: 24, luminance: 10 },
      orange: { hue: -10, saturation: 8, luminance: 14 },
      yellow: { hue: -12, saturation: 28, luminance: 16 }
    },
    seedIntensityBoost: 2.35,
    lutIntensityBoost: 2.35,
    isPremium: true
  },
  'cinematic-ice-blue': {
    previewTone: '#A8B9C9',
    adjustmentSeed: { temperature: -14, highlights: -6, contrast: 10, saturation: 6 },
    isPremium: true
  },
  'vintage-overlay': {
    previewTone: '#B6844E',
    adjustmentSeed: {
      exposure: -2,
      contrast: -14,
      shadows: 30,
      highlights: -30,
      temperature: 34,
      saturation: -38,
      haze: 24,
      sharpness: -16,
      vignette: 24,
      grain: 72
    },
    seedIntensityBoost: 1.5,
    lutIntensityBoost: 1.5,
    isPremium: true
  },
  'vivid-1': {
    previewTone: '#8D8A86',
    defaultIntensity: 100,
    adjustmentSeed: {
      contrast: 25,
      grain: 110,
      shadows: -15,
      saturation: -100,
      highlights: 12,
      vignette: 12
    },
    seedIntensityBoost: 1.3,
    lutIntensityBoost: 1.6,
    grainBoost: 1.5,
    isPremium: true
  },
  'vivid-2': {
    previewTone: '#C9D4E2',
    adjustmentSeed: { contrast: 14, saturation: 16, temperature: -4 },
    isPremium: true
  },
  'vivid-3': {
    previewTone: '#BEA6A0',
    adjustmentSeed: { contrast: 18, saturation: 14, highlights: -8 },
    isPremium: true
  },
  'vivid-4': {
    previewTone: '#D1C5B3',
    adjustmentSeed: { contrast: -15, shadows: 20, saturation: -10, grain: 32, haze: 8, temperature: 6 },
    lutIntensityBoost: 1.2,
    isPremium: true
  },
  'vivid-5': {
    previewTone: '#D7B06F',
    adjustmentSeed: { exposure: 6, contrast: -8, shadows: 24, highlights: 14, saturation: 22, temperature: 34, haze: 10, grain: 12 },
    seedIntensityBoost: 2.4,
    lutIntensityBoost: 2.7,
    isPremium: true
  }
};

const DEFAULT_GENERATED_CONFIG: GeneratedPresetConfig = {
  previewTone: '#D6CEC1',
  adjustmentSeed: { contrast: 8, saturation: 6 },
  isPremium: true
};

const FEATURED_GENERATED_IDS = ['cinematic-ice-blue', 'teal-and-orange', 'vintage-overlay'] as const;

const GENERATED_PRESETS: Preset[] = GENERATED_LUTS.map((lut) => {
  const config = GENERATED_PRESET_CONFIG[lut.id] ?? DEFAULT_GENERATED_CONFIG;

  return {
    id: `generated-${lut.id}`,
    name: lut.appName,
    lutId: lut.id,
    previewTone: config.previewTone,
    adjustmentSeed: config.adjustmentSeed,
    hslSeed: config.hslSeed,
    defaultIntensity: config.defaultIntensity,
    seedIntensityBoost: config.seedIntensityBoost,
    lutIntensityBoost: config.lutIntensityBoost,
    grainBoost: config.grainBoost,
    isPremium: config.isPremium
  };
});

const isPreset = (value: Preset | undefined): value is Preset => Boolean(value);

const generatedPresetById = new Map(GENERATED_PRESETS.map((preset) => [String(preset.lutId), preset]));

const featuredGeneratedPresets = FEATURED_GENERATED_IDS.map((id) => generatedPresetById.get(id)).filter(isPreset);
const otherGeneratedPresets = GENERATED_PRESETS.filter((preset) => !FEATURED_GENERATED_IDS.includes(String(preset.lutId) as (typeof FEATURED_GENERATED_IDS)[number]));

export const presets: Preset[] = [...featuredGeneratedPresets, ...ISLAND_CORE_PRESETS, ...otherGeneratedPresets];


