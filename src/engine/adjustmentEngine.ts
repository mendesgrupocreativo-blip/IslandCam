import { presets } from '@/data/presets';
import { combinePresetAndAdjustments } from '@/services/presetEngine';
import { EditorAdjustments, GrainType } from '@/types/editor';

type BaseUniforms = {
  exposure: number;
  contrast: number;
  shadows: number;
  highlights: number;
  temperature: number;
  saturation: number;
  sharpness: number;
  grain: number;
  grainSize: number;
  grainDensity: number;
  grainType: number;
  vignette: number;
  haze: number;
  blur: number;
  focus: number;
};

const signed = (value: number, gain = 1) => (Math.max(-100, Math.min(100, value)) / 100) * gain;
const unit = (value: number, gain = 1) => (Math.max(0, Math.min(100, value)) / 100) * gain;

const grainTypeToUniform = (grainType: GrainType) => {
  if (grainType === 'fine') {
    return 0;
  }

  if (grainType === 'rough') {
    return 2;
  }

  return 1;
};

export function buildBaseUniforms(
  adjustments: EditorAdjustments,
  presetId: string | null,
  presetIntensity: number,
  grainType: GrainType
): BaseUniforms {
  const preset = presets.find((item) => item.id === presetId);
  const merged = combinePresetAndAdjustments(adjustments, presetId, presetIntensity);
  const grainBoost = preset?.grainBoost ?? 1;

  return {
    exposure: signed(merged.exposure, 1.25),
    contrast: signed(merged.contrast, 1.1),
    shadows: signed(merged.shadows, 1.0),
    highlights: signed(merged.highlights, 1.0),
    temperature: signed(merged.temperature, 1.0),
    saturation: signed(merged.saturation, 1.1),
    sharpness: signed(merged.sharpness, 1.0),
    grain: unit(merged.grain, grainBoost),
    grainSize: unit(merged.grainSize, 1.0),
    grainDensity: unit(merged.grainDensity, 1.0),
    grainType: grainTypeToUniform(grainType),
    vignette: unit(merged.vignette, 1.0),
    haze: signed(merged.haze, 1.0),
    blur: unit(merged.blur, 1.0),
    focus: unit(merged.focus, 1.0)
  };
}
