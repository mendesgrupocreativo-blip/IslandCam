import { DEFAULT_EDITOR_ADJUSTMENTS, AdjustmentKey, EditorTab, HslGroup } from '@/types/editor';

export type AdjustmentRange = {
  min: number;
  max: number;
  step: number;
  defaultValue: number;
};

export type AdjustmentConfig = AdjustmentRange & {
  key: AdjustmentKey;
  label: string;
  tab: Exclude<EditorTab, 'Presets' | 'Recortar'>;
};

export const hslGroups: Array<{ key: HslGroup; label: string }> = [
  { key: 'red', label: 'Rojo' },
  { key: 'orange', label: 'Naranja' },
  { key: 'yellow', label: 'Amarillo' },
  { key: 'green', label: 'Verde' },
  { key: 'aqua', label: 'Aqua' },
  { key: 'blue', label: 'Azul' },
  { key: 'purple', label: 'Purpura' },
  { key: 'magenta', label: 'Magenta' }
];

export const adjustmentRangeByKey: Record<AdjustmentKey, AdjustmentRange> = {
  exposure: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.exposure },
  contrast: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.contrast },
  saturation: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.saturation },
  temperature: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.temperature },
  shadows: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.shadows },
  highlights: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.highlights },
  vignette: { min: 0, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.vignette },
  sharpness: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.sharpness },
  grain: { min: 0, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.grain },
  grainSize: { min: 0, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.grainSize },
  grainDensity: { min: 0, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.grainDensity },
  haze: { min: -100, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.haze },
  blur: { min: 0, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.blur },
  focus: { min: 0, max: 100, step: 1, defaultValue: DEFAULT_EDITOR_ADJUSTMENTS.focus }
};

export const editorAdjustmentsConfig: AdjustmentConfig[] = [
  { key: 'exposure', label: 'Exposicion', tab: 'Esenciales', ...adjustmentRangeByKey.exposure },
  { key: 'contrast', label: 'Contraste', tab: 'Esenciales', ...adjustmentRangeByKey.contrast },
  { key: 'shadows', label: 'Sombras', tab: 'Esenciales', ...adjustmentRangeByKey.shadows },
  { key: 'highlights', label: 'Luces', tab: 'Esenciales', ...adjustmentRangeByKey.highlights },
  { key: 'sharpness', label: 'Nitidez', tab: 'Esenciales', ...adjustmentRangeByKey.sharpness },
  { key: 'temperature', label: 'Temperatura', tab: 'Color', ...adjustmentRangeByKey.temperature },
  { key: 'saturation', label: 'Saturacion', tab: 'Color', ...adjustmentRangeByKey.saturation },
  { key: 'grain', label: 'Grano', tab: 'Efectos', ...adjustmentRangeByKey.grain },
  { key: 'grainSize', label: 'Tamano de grano', tab: 'Efectos', ...adjustmentRangeByKey.grainSize },
  { key: 'grainDensity', label: 'Densidad de grano', tab: 'Efectos', ...adjustmentRangeByKey.grainDensity },
  { key: 'vignette', label: 'Vineta', tab: 'Efectos', ...adjustmentRangeByKey.vignette },
  { key: 'haze', label: 'Neblina', tab: 'Efectos', ...adjustmentRangeByKey.haze },
  { key: 'blur', label: 'Desenfoque', tab: 'Efectos', ...adjustmentRangeByKey.blur },
  { key: 'focus', label: 'Enfoque', tab: 'Efectos', ...adjustmentRangeByKey.focus }
];

export const clampAdjustmentValue = (key: AdjustmentKey, value: number) => {
  const range = adjustmentRangeByKey[key];
  return Math.max(range.min, Math.min(range.max, value));
};

