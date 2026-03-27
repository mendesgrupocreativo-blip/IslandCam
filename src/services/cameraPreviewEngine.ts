const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export type CameraPreviewControls = {
  filterIntensity: number;
  exposure: number;
  brightness: number;
};

export type CameraPreviewLayers = {
  toneOpacity: number;
  exposureColor: string;
  exposureOpacity: number;
  brightnessColor: string;
  brightnessOpacity: number;
};

export function getCameraPreviewLayers({
  filterIntensity,
  exposure,
  brightness
}: CameraPreviewControls): CameraPreviewLayers {
  const safeIntensity = clamp(filterIntensity, 0, 100);
  const safeExposure = clamp(exposure, -100, 100);
  const safeBrightness = clamp(brightness, -100, 100);

  const toneOpacity = 0.04 + (safeIntensity / 100) * 0.32;
  const exposureStrength = Math.abs(safeExposure) / 100;
  const brightnessStrength = Math.abs(safeBrightness) / 100;

  return {
    toneOpacity,
    exposureColor: safeExposure >= 0 ? '#FFFFFF' : '#000000',
    exposureOpacity: exposureStrength * (safeExposure >= 0 ? 0.24 : 0.2),
    brightnessColor: safeBrightness >= 0 ? '#FFFFFF' : '#000000',
    brightnessOpacity: brightnessStrength * (safeBrightness >= 0 ? 0.18 : 0.14)
  };
}

