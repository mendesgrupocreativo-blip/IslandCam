import { vec } from '@shopify/react-native-skia';

import { LUT_GRID_SIZE } from '@/constants/luts';
import { presets } from '@/data/presets';
import { buildBaseUniforms } from '@/engine/adjustmentEngine';
import { buildHslUniforms } from '@/engine/hslEngine';
import { combinePresetAndHslAdjustments } from '@/services/presetEngine';
import { EditorAdjustments, GrainType, HslAdjustments } from '@/types/editor';

const DEFAULT_LUT_INTENSITY_BOOST = 2.25;

const clampPresetIntensity = (presetIntensity: number) => Math.max(0, Math.min(100, presetIntensity)) / 100;

type PreviewRendererInput = {
  adjustments: EditorAdjustments;
  hslAdjustments: HslAdjustments;
  selectedPresetId: string | null;
  presetIntensity: number;
  grainType: GrainType;
  width: number;
  height: number;
};

export function buildPreviewUniforms({
  adjustments,
  hslAdjustments,
  selectedPresetId,
  presetIntensity,
  grainType,
  width,
  height
}: PreviewRendererInput) {
  const base = buildBaseUniforms(adjustments, selectedPresetId, presetIntensity, grainType);
  const mergedHslAdjustments = combinePresetAndHslAdjustments(hslAdjustments, selectedPresetId, presetIntensity);
  const hsl = buildHslUniforms(mergedHslAdjustments);
  const preset = presets.find((item) => item.id === selectedPresetId);
  const lutIntensityBoost = preset?.lutIntensityBoost ?? DEFAULT_LUT_INTENSITY_BOOST;

  return {
    ...base,
    ...hsl,
    resolution: vec(width, height),
    lutSize: LUT_GRID_SIZE,
    lutIntensity: clampPresetIntensity(presetIntensity) * lutIntensityBoost
  };
}
