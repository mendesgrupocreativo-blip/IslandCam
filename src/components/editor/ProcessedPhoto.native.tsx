import { memo, useMemo, useState } from 'react';
import { LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';
import { Canvas, Fill, ImageShader, Shader, Skia, useImage } from '@shopify/react-native-skia';

import { colors, radius, spacing, typography } from '@/constants/theme';
import { buildPreviewUniforms } from '@/engine/previewRenderer';
import { PHOTO_EDITOR_SHADER } from '@/engine/photoEditorShader';
import { getLutDefinition } from '@/services/lutService';
import { EditorAdjustments, GrainType, HslAdjustments } from '@/types/editor';
import { LutLoadStatus, LutId } from '@/types/lut';

export type ProcessedPhotoProps = {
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

const runtimeEffect = Skia?.RuntimeEffect?.Make?.(PHOTO_EDITOR_SHADER) ?? null;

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
  selectedLutId,
  presetIntensity,
  placeholderText = 'Selecciona una fotografia'
}: ProcessedPhotoProps) {
  const [bounds, setBounds] = useState({ width: 0, height: 0 });
  const lutDefinition = useMemo(() => getLutDefinition(selectedLutId), [selectedLutId]);

  const image = useImage(imageUri || undefined);
  const lutImage = useImage(lutDefinition.source);

  const uniforms = useMemo(() => {
    const width = Math.max(bounds.width, 1);
    const height = Math.max(bounds.height, 1);

    return {
      ...buildPreviewUniforms({
        adjustments,
        hslAdjustments,
        selectedPresetId,
        presetIntensity,
        grainType,
        width,
        height
      }),
      lutSize: lutDefinition.size
    };
  }, [adjustments, bounds.height, bounds.width, grainType, hslAdjustments, lutDefinition.size, presetIntensity, selectedPresetId]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    const height = event.nativeEvent.layout.height;
    if (!width || !height) {
      return;
    }
    setBounds({ width, height });
  };

  const status: LutLoadStatus = useMemo(() => {
    if (!imageUri) {
      return 'idle';
    }

    if (!runtimeEffect) {
      return 'error';
    }

    if (!image || !lutImage || bounds.width <= 0 || bounds.height <= 0) {
      return 'loading';
    }

    return 'loaded';
  }, [bounds.height, bounds.width, image, imageUri, lutImage]);

  if (!imageUri) {
    return (
      <View style={[styles.placeholder, { backgroundColor: tone, aspectRatio, borderRadius }]}>
        <Text style={styles.placeholderText}>{placeholderText}</Text>
      </View>
    );
  }

  const canRender = status === 'loaded' && Boolean(runtimeEffect && image && lutImage);

  return (
    <View style={[styles.container, { backgroundColor: tone, aspectRatio, borderRadius }]} onLayout={handleLayout}>
      {canRender ? (
        <Canvas style={StyleSheet.absoluteFill}>
          <Fill>
            <Shader source={runtimeEffect!} uniforms={uniforms}>
              <ImageShader
                image={image!}
                x={0}
                y={0}
                width={Math.max(bounds.width, 1)}
                height={Math.max(bounds.height, 1)}
                fit={contentFit}
              />
              <ImageShader image={lutImage!} x={0} y={0} width={1} height={1} fit="fill" />
            </Shader>
          </Fill>
        </Canvas>
      ) : (
        <View style={styles.placeholderFallback}>
          <Text style={styles.placeholderText}>
            {status === 'error' ? 'Shader no disponible en este entorno' : 'Procesando imagen...'}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden'
  },
  placeholderFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface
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
