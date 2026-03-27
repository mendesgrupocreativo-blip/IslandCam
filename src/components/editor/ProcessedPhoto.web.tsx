import { memo, useMemo } from 'react';
import { Image, ImageStyle, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { combinePresetAndAdjustments, combinePresetAndHslAdjustments } from '@/services/presetEngine';
import { DEFAULT_HSL_ADJUSTMENTS, GrainType } from '@/types/editor';
import { EditorAdjustments, HslAdjustments } from '@/types/editor';
import { LutId } from '@/types/lut';

type ProcessedPhotoProps = {
  imageUri: string | null;
  tone: string;
  aspectRatio: number;
  borderRadius?: number;
  contentFit?: 'contain' | 'cover';
  adjustments: EditorAdjustments;
  hslAdjustments: HslAdjustments;
  grainType?: GrainType;
  selectedPresetId: string | null;
  selectedLutId: LutId;
  presetIntensity: number;
  placeholderText?: string;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function buildNoiseTextureDataUri(grainType: GrainType, density: number) {
  if (typeof document === 'undefined') {
    return null;
  }

  const size = 160;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  context.clearRect(0, 0, size, size);

  const baseCell = grainType === 'rough' ? 3 : grainType === 'classic' ? 2 : 1;
  const chance = clamp(0.12 + density * 0.82, 0.08, 0.95);

  for (let y = 0; y < size; y += baseCell) {
    for (let x = 0; x < size; x += baseCell) {
      if (Math.random() > chance) {
        continue;
      }

      const random = Math.random() - 0.5;
      const amplitude = grainType === 'rough' ? 168 : grainType === 'classic' ? 120 : 86;
      const shade = clamp(Math.round(128 + random * amplitude), 0, 255);
      context.fillStyle = `rgb(${shade},${shade},${shade})`;
      context.fillRect(x, y, baseCell, baseCell);
    }
  }

  return canvas.toDataURL('image/png');
}

function ProcessedPhotoBase({
  imageUri,
  tone,
  aspectRatio,
  borderRadius = radius.xl,
  contentFit = 'contain',
  adjustments,
  hslAdjustments,
  grainType = 'classic',
  selectedPresetId,
  presetIntensity,
  placeholderText = 'Selecciona una fotografia'
}: ProcessedPhotoProps) {
  const mergedAdjustments = useMemo(
    () => combinePresetAndAdjustments(adjustments, selectedPresetId, presetIntensity),
    [adjustments, presetIntensity, selectedPresetId]
  );
  const mergedHslAdjustments = useMemo(
    () => combinePresetAndHslAdjustments(hslAdjustments, selectedPresetId, presetIntensity),
    [hslAdjustments, presetIntensity, selectedPresetId]
  );

  const webFilterStyle = useMemo(() => {
    const usesHslPreset = selectedPresetId !== null;
    const hslSource = usesHslPreset ? mergedHslAdjustments : DEFAULT_HSL_ADJUSTMENTS;

    const aquaBlueHue = (hslSource.aqua.hue + hslSource.blue.hue) / 2;
    const aquaBlueSaturation = (hslSource.aqua.saturation + hslSource.blue.saturation) / 2;
    const aquaBlueLuminance = (hslSource.aqua.luminance + hslSource.blue.luminance) / 2;

    const hazePositive = clamp(mergedAdjustments.haze / 100, 0, 1);
    const hazeNegative = clamp((-mergedAdjustments.haze) / 100, 0, 1);
    const focusBoost = clamp(mergedAdjustments.focus / 100, 0, 1);
    const temperature = clamp(mergedAdjustments.temperature / 100, -1, 1);
    const shadows = clamp(mergedAdjustments.shadows / 100, -1, 1);
    const highlights = clamp(mergedAdjustments.highlights / 100, -1, 1);
    const sharpness = clamp(mergedAdjustments.sharpness / 100, -1, 1);

    const brightness =
      1 +
      mergedAdjustments.exposure / 170 +
      shadows * 0.24 +
      highlights * 0.1 +
      hazePositive * 0.18 -
      hazeNegative * 0.05;

    const contrast =
      1 +
      mergedAdjustments.contrast / 140 +
      highlights * 0.22 -
      shadows * 0.18 +
      sharpness * 0.2 -
      hazePositive * 0.34 +
      hazeNegative * 0.35 +
      focusBoost * 0.12;

    const saturation =
      1 +
      mergedAdjustments.saturation / 130 +
      aquaBlueSaturation / 320 -
      hazePositive * 0.26 +
      hazeNegative * 0.08 +
      Math.max(temperature, 0) * 0.04;

    const hueRotate = aquaBlueHue * 0.9 - temperature * 8;
    const grayscale = Math.max(0, Math.min(0.42, (-aquaBlueSaturation + -aquaBlueLuminance) / 360));
    const blur = Math.max(0, mergedAdjustments.blur / 22 + Math.max(-sharpness, 0) * 0.8 - focusBoost * 1.6);
    const sepia = Math.max(0, temperature) * 0.28;

    const filter =
      `brightness(${brightness.toFixed(3)}) ` +
      `contrast(${contrast.toFixed(3)}) ` +
      `saturate(${saturation.toFixed(3)}) ` +
      `hue-rotate(${hueRotate.toFixed(1)}deg) ` +
      `sepia(${sepia.toFixed(3)}) ` +
      `grayscale(${grayscale.toFixed(3)}) ` +
      `blur(${blur.toFixed(2)}px)`;

    return {
      filter,
      temperature,
      shadows,
      highlights
    };
  }, [
    mergedAdjustments.blur,
    mergedAdjustments.contrast,
    mergedAdjustments.exposure,
    mergedAdjustments.focus,
    mergedAdjustments.haze,
    mergedAdjustments.highlights,
    mergedAdjustments.saturation,
    mergedAdjustments.shadows,
    mergedAdjustments.sharpness,
    mergedAdjustments.temperature,
    mergedHslAdjustments,
    selectedPresetId
  ]);

  const coolCastOpacity = useMemo(() => {
    const aquaBlueSaturation = (mergedHslAdjustments.aqua.saturation + mergedHslAdjustments.blue.saturation) / 2;
    const aquaBlueHue = (mergedHslAdjustments.aqua.hue + mergedHslAdjustments.blue.hue) / 2;
    const force = Math.max(0, (-aquaBlueSaturation - aquaBlueHue * 0.2) / 220);
    return Math.min(0.24, force);
  }, [mergedHslAdjustments]);

  const temperatureWarmOpacity = useMemo(() => {
    return Math.max(0, webFilterStyle.temperature) * 0.28;
  }, [webFilterStyle.temperature]);

  const temperatureCoolOpacity = useMemo(() => {
    return Math.max(0, -webFilterStyle.temperature) * 0.24;
  }, [webFilterStyle.temperature]);

  const hazeOverlayOpacity = useMemo(() => {
    return clamp(mergedAdjustments.haze / 100, 0, 1) * 0.34;
  }, [mergedAdjustments.haze]);

  const highlightsOverlayOpacity = useMemo(() => {
    return Math.max(0, webFilterStyle.highlights) * 0.14;
  }, [webFilterStyle.highlights]);

  const shadowsOverlayOpacity = useMemo(() => {
    return Math.max(0, -webFilterStyle.shadows) * 0.18;
  }, [webFilterStyle.shadows]);

  const vignetteOpacity = useMemo(() => {
    return clamp(mergedAdjustments.vignette / 100, 0, 1) * 0.68;
  }, [mergedAdjustments.vignette]);

  const grainOverlayOpacity = useMemo(() => {
    const amount = clamp(mergedAdjustments.grain / 100, 0, 1);
    const density = clamp(mergedAdjustments.grainDensity / 100, 0, 1);
    return Math.min(0.48, amount * (0.3 + density * 0.9));
  }, [mergedAdjustments.grain, mergedAdjustments.grainDensity]);

  const grainTexture = useMemo(() => {
    if (grainOverlayOpacity <= 0) {
      return null;
    }

    const density = clamp(mergedAdjustments.grainDensity / 100, 0, 1);
    return buildNoiseTextureDataUri(grainType, density);
  }, [grainOverlayOpacity, grainType, mergedAdjustments.grainDensity]);

  if (!imageUri) {
    return (
      <View style={[styles.placeholder, { backgroundColor: tone, aspectRatio, borderRadius }]}>
        <Text style={styles.placeholderText}>{placeholderText}</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: tone, aspectRatio, borderRadius }]}>
      <Image source={{ uri: imageUri }} style={[styles.image, { filter: webFilterStyle.filter } as unknown as ImageStyle]} resizeMode={contentFit} />

      {hazeOverlayOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.hazeOverlay, { opacity: hazeOverlayOpacity }, { mixBlendMode: 'screen' } as never]}
        />
      ) : null}

      {highlightsOverlayOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.highlightsOverlay, { opacity: highlightsOverlayOpacity }, { mixBlendMode: 'screen' } as never]}
        />
      ) : null}

      {shadowsOverlayOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.shadowsOverlay, { opacity: shadowsOverlayOpacity }, { mixBlendMode: 'multiply' } as never]}
        />
      ) : null}

      {temperatureWarmOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.warmOverlay, { opacity: temperatureWarmOpacity }, { mixBlendMode: 'soft-light' } as never]}
        />
      ) : null}

      {temperatureCoolOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.coolOverlay, { opacity: temperatureCoolOpacity }, { mixBlendMode: 'soft-light' } as never]}
        />
      ) : null}

      {coolCastOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[styles.coolCast, { opacity: coolCastOpacity }, { mixBlendMode: 'color' } as never]}
        />
      ) : null}

      {grainTexture && grainOverlayOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.grainOverlay,
            {
              opacity: grainOverlayOpacity,
              backgroundImage: `url(${grainTexture})`,
              backgroundRepeat: 'repeat'
            } as never,
            { mixBlendMode: 'soft-light' } as never
          ]}
        />
      ) : null}

      {vignetteOpacity > 0 ? (
        <View
          pointerEvents="none"
          style={[
            styles.vignette,
            {
              opacity: vignetteOpacity,
              backgroundImage:
                'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 52%, rgba(0,0,0,0.9) 100%)'
            } as never,
            { mixBlendMode: 'multiply' } as never
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden',
    position: 'relative'
  },
  image: {
    width: '100%',
    height: '100%'
  },
  hazeOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF'
  },
  highlightsOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFF8EC'
  },
  shadowsOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#141414'
  },
  warmOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFB36B'
  },
  coolOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#7AA8D8'
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent'
  },
  coolCast: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#6E918A'
  },
  grainOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#8E8E8E'
  },
  placeholder: {
    width: '100%',
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg
  },
  placeholderText: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  }
});

const ProcessedPhoto = memo(ProcessedPhotoBase);
export default ProcessedPhoto;
