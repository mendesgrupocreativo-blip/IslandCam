import { DEFAULT_LUT_ID, LUT_DEFINITIONS } from '@/constants/luts';
import { presets } from '@/data/presets';
import { LutDefinition, LutId } from '@/types/lut';

export function getLutDefinition(lutId: LutId | null | undefined): LutDefinition {
  if (!lutId) {
    return LUT_DEFINITIONS[DEFAULT_LUT_ID];
  }

  return LUT_DEFINITIONS[lutId] ?? LUT_DEFINITIONS[DEFAULT_LUT_ID];
}

export function getPresetLutId(presetId: string | null | undefined): LutId {
  if (!presetId) {
    return DEFAULT_LUT_ID;
  }

  const preset = presets.find((item) => item.id === presetId);
  return preset?.lutId ?? DEFAULT_LUT_ID;
}
