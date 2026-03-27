import { memo, useMemo, useState } from 'react';
import { ActivityIndicator, LayoutChangeEvent, StyleSheet, Text, View } from 'react-native';

import BeforeAfterViewer from '@/components/editor/BeforeAfterViewer';
import { spacing, typography } from '@/constants/theme';
import { presets } from '@/data/presets';
import { useImageAspectRatio } from '@/hooks/useImageAspectRatio';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';

type ImageCanvasProps = {
  maxHeight?: number;
};

function ImageCanvasBase({ maxHeight }: ImageCanvasProps) {
  const appColors = useAppColors();
  const image = useEditorStore((state) => state.image);
  const adjustments = useEditorStore((state) => state.adjustments);
  const hslAdjustments = useEditorStore((state) => state.hslAdjustments);
  const grainType = useEditorStore((state) => state.grainType);
  const selectedPresetId = useEditorStore((state) => state.selectedPresetId);
  const selectedLutId = useEditorStore((state) => state.selectedLutId);
  const presetIntensity = useEditorStore((state) => state.presetIntensity);
  const imageAspectRatio = useImageAspectRatio(image.uri);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  const maxCanvasHeight = useMemo(() => {
    const measuredHeight = viewportSize.height;
    const providedHeight = maxHeight && maxHeight > 0 ? maxHeight : measuredHeight;
    if (!providedHeight || providedHeight <= 0) {
      return 420;
    }
    return Math.max(220, providedHeight - spacing.sm);
  }, [maxHeight, viewportSize.height]);

  const fittedSize = useMemo(() => {
    if (!viewportSize.width || !imageAspectRatio) {
      return null;
    }

    const availableWidth = Math.max(140, viewportSize.width);
    const availableHeight = Math.max(220, maxCanvasHeight);

    const widthFromFullHeight = availableHeight * imageAspectRatio;
    if (widthFromFullHeight <= availableWidth) {
      return { width: widthFromFullHeight, height: availableHeight };
    }

    return { width: availableWidth, height: availableWidth / imageAspectRatio };
  }, [viewportSize.width, imageAspectRatio, maxCanvasHeight]);

  const handleFrameLayout = (event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    const nextHeight = event.nativeEvent.layout.height;
    if (!nextWidth || !nextHeight) {
      return;
    }

    if (Math.abs(nextWidth - viewportSize.width) < 1 && Math.abs(nextHeight - viewportSize.height) < 1) {
      return;
    }

    setViewportSize({ width: nextWidth, height: nextHeight });
  };

  const selectedTone = presets.find((item) => item.id === selectedPresetId)?.previewTone ?? '#E8E5DF';

  return (
    <View style={styles.frame} onLayout={handleFrameLayout}>
      <View style={styles.canvasCenter}>
        <View style={[styles.canvasBox, fittedSize ? { width: fittedSize.width } : styles.canvasBoxFill]}>
          <View style={styles.shadowFrame}>
            <BeforeAfterViewer
              imageUri={image.uri}
              tone={selectedTone}
              aspectRatio={imageAspectRatio}
              adjustments={adjustments}
              hslAdjustments={hslAdjustments}
              grainType={grainType}
              selectedPresetId={selectedPresetId}
              selectedLutId={selectedLutId}
              presetIntensity={presetIntensity}
            />
          </View>

          {image.status === 'loading' ? (
            <View style={styles.overlayMessage}>
              <ActivityIndicator size="small" color={appColors.textSecondary} />
              <Text style={[styles.caption, { color: appColors.textSecondary }]}>Cargando imagen...</Text>
            </View>
          ) : null}

          {image.status === 'error' && image.error ? (
            <View style={styles.overlayMessage}>
              <Text style={[styles.caption, { color: appColors.textSecondary }]}>No se pudo importar</Text>
              <Text style={[styles.error, { color: appColors.textSecondary }]}>{image.error}</Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    width: '100%',
    flex: 1,
    minHeight: 0
  },
  canvasCenter: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  canvasBox: {
    position: 'relative',
    width: '100%'
  },
  canvasBoxFill: {
    width: '100%'
  },
  shadowFrame: {
    width: '100%',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 2
  },
  overlayMessage: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg
  },
  caption: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  },
  error: {
    ...typography.caption,
    textAlign: 'center',
    letterSpacing: 0.3,
    textTransform: 'none'
  }
});

const ImageCanvas = memo(ImageCanvasBase);
export default ImageCanvas;
