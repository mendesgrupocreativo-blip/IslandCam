import { adjustmentRangeByKey, clampAdjustmentValue } from '@/constants/editorAdjustments';
import { presets } from '@/data/presets';
import { EditorAdjustments, HslAdjustments, HslChannel, HslGroup } from '@/types/editor';

const DEFAULT_PRESET_SEED_BOOST = 2.25;

const clampPresetIntensity = (presetIntensity: number) => Math.max(0, Math.min(100, presetIntensity)) / 100;
const clampHsl = (value: number) => Math.max(-100, Math.min(100, value));

const getPresetById = (presetId: string | null) => presets.find((item) => item.id === presetId);

export function combinePresetAndAdjustments(
  manualAdjustments: EditorAdjustments,
  presetId: string | null,
  presetIntensity: number
) {
  const preset = getPresetById(presetId);
  const boost = preset?.seedIntensityBoost ?? DEFAULT_PRESET_SEED_BOOST;
  const intensity = clampPresetIntensity(presetIntensity) * boost;
  const presetSeed = preset?.adjustmentSeed ?? {};
  const merged = { ...manualAdjustments };

  (Object.keys(adjustmentRangeByKey) as Array<keyof EditorAdjustments>).forEach((key) => {
    const seedValue = presetSeed[key] ?? 0;
    merged[key] = clampAdjustmentValue(key, manualAdjustments[key] + seedValue * intensity);
  });

  return merged;
}

export function combinePresetAndHslAdjustments(
  manualHslAdjustments: HslAdjustments,
  presetId: string | null,
  presetIntensity: number
) {
  const preset = getPresetById(presetId);
  const boost = preset?.seedIntensityBoost ?? DEFAULT_PRESET_SEED_BOOST;
  const intensity = clampPresetIntensity(presetIntensity) * boost;
  const presetHslSeed = preset?.hslSeed ?? {};

  const merged = { ...manualHslAdjustments };

  (Object.keys(manualHslAdjustments) as HslGroup[]).forEach((group) => {
    const groupSeed = presetHslSeed[group];
    if (!groupSeed) {
      return;
    }

    const nextGroup = { ...merged[group] };

    (Object.keys(nextGroup) as HslChannel[]).forEach((channel) => {
      const seedValue = groupSeed[channel] ?? 0;
      nextGroup[channel] = clampHsl(manualHslAdjustments[group][channel] + seedValue * intensity);
    });

    merged[group] = nextGroup;
  });

  return merged;
}


