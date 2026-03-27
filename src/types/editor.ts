import { LutId } from '@/types/lut';

export type EditorTab = 'Presets' | 'Esenciales' | 'Color' | 'Efectos' | 'Recortar';

export type AdjustmentKey =
  | 'exposure'
  | 'contrast'
  | 'saturation'
  | 'temperature'
  | 'shadows'
  | 'highlights'
  | 'vignette'
  | 'sharpness'
  | 'grain'
  | 'grainSize'
  | 'grainDensity'
  | 'haze'
  | 'blur'
  | 'focus';

export type GrainType = 'fine' | 'classic' | 'rough';

export type HslGroup = 'red' | 'orange' | 'yellow' | 'green' | 'aqua' | 'blue' | 'purple' | 'magenta';
export type HslChannel = 'hue' | 'saturation' | 'luminance';
export type HslAdjustment = Record<HslChannel, number>;
export type HslAdjustments = Record<HslGroup, HslAdjustment>;
export type PresetHslSeed = Partial<Record<HslGroup, Partial<HslAdjustment>>>;

export interface Preset {
  id: string;
  name: string;
  lutId: LutId;
  isPremium?: boolean;
  defaultIntensity?: number;
  previewTone: string;
  adjustmentSeed: Partial<Record<AdjustmentKey, number>>;
  hslSeed?: PresetHslSeed;
  seedIntensityBoost?: number;
  lutIntensityBoost?: number;
  grainBoost?: number;
}

export type EditorAdjustments = Record<AdjustmentKey, number>;

export const DEFAULT_EDITOR_ADJUSTMENTS: EditorAdjustments = {
  exposure: 0,
  contrast: 0,
  saturation: 0,
  temperature: 0,
  shadows: 0,
  highlights: 0,
  vignette: 0,
  sharpness: 0,
  grain: 0,
  grainSize: 40,
  grainDensity: 55,
  haze: 0,
  blur: 0,
  focus: 0
};

const defaultHslAdjustment: HslAdjustment = {
  hue: 0,
  saturation: 0,
  luminance: 0
};

export const DEFAULT_HSL_ADJUSTMENTS: HslAdjustments = {
  red: { ...defaultHslAdjustment },
  orange: { ...defaultHslAdjustment },
  yellow: { ...defaultHslAdjustment },
  green: { ...defaultHslAdjustment },
  aqua: { ...defaultHslAdjustment },
  blue: { ...defaultHslAdjustment },
  purple: { ...defaultHslAdjustment },
  magenta: { ...defaultHslAdjustment }
};

export type EditorImageStatus = 'idle' | 'loading' | 'loaded' | 'error';

export type EditorImageState = {
  uri: string | null;
  status: EditorImageStatus;
  error: string | null;
};
