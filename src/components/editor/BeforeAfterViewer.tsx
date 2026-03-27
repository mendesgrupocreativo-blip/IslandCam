import { memo, useMemo, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, PanResponder, StyleSheet, Text, View } from 'react-native';

import ProcessedPhoto from '@/components/editor/ProcessedPhoto';
import { colors, radius, spacing, typography } from '@/constants/theme';
import {
  DEFAULT_EDITOR_ADJUSTMENTS,
  DEFAULT_HSL_ADJUSTMENTS,
  EditorAdjustments,
  GrainType,
  HslAdjustments
} from '@/types/editor';
import { LutId } from '@/types/lut';

type BeforeAfterViewerProps = {
  imageUri: string | null;
  tone: string;
  aspectRatio: number;
  placeholderText?: string;
  adjustments: EditorAdjustments;
  hslAdjustments: HslAdjustments;
  grainType?: GrainType;
  selectedPresetId: string | null;
  selectedLutId: LutId;
  presetIntensity: number;
};

const HANDLE_SIZE = 18;
const LABEL_INSET_HORIZONTAL = radius.md + spacing.md;
const LABEL_INSET_TOP = spacing.md;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function BeforeAfterViewerBase({
  imageUri,
  tone,
  aspectRatio,
  placeholderText,
  adjustments,
  hslAdjustments,
  grainType = 'classic',
  selectedPresetId,
  selectedLutId,
  presetIntensity
}: BeforeAfterViewerProps) {
  const [splitRatio, setSplitRatio] = useState(0.5);
  const [canvasWidth, setCanvasWidth] = useState(0);

  const showCompare = Boolean(imageUri) && canvasWidth > 0;
  const splitX = showCompare ? clamp(splitRatio * canvasWidth, 0, canvasWidth) : 0;

  const updateSplit = (event: GestureResponderEvent) => {
    if (!canvasWidth) {
      return;
    }

    const locationX = event.nativeEvent.locationX;
    const nextRatio = clamp(locationX / canvasWidth, 0, 1);
    setSplitRatio(nextRatio);
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => showCompare,
        onMoveShouldSetPanResponder: () => showCompare,
        onPanResponderGrant: (event) => updateSplit(event),
        onPanResponderMove: (event) => updateSplit(event)
      }),
    [showCompare, canvasWidth]
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (!width) {
      return;
    }
    setCanvasWidth(width);
  };

  return (
    <View style={styles.container} onLayout={handleLayout}>
      <ProcessedPhoto
        imageUri={imageUri}
        tone={tone}
        aspectRatio={aspectRatio}
        placeholderText={placeholderText}
        adjustments={adjustments}
        hslAdjustments={hslAdjustments}
        grainType={grainType}
        selectedPresetId={selectedPresetId}
        selectedLutId={selectedLutId}
        presetIntensity={presetIntensity}
      />

      {showCompare ? (
        <>
          <View style={[styles.clipLayer, { width: splitX }]}>
            <View style={{ width: canvasWidth }}>
              <ProcessedPhoto
                imageUri={imageUri}
                tone={tone}
                aspectRatio={aspectRatio}
                adjustments={DEFAULT_EDITOR_ADJUSTMENTS}
                hslAdjustments={DEFAULT_HSL_ADJUSTMENTS}
                grainType={'classic'}
                selectedPresetId={null}
                selectedLutId={'identity'}
                presetIntensity={0}
              />
            </View>
          </View>

          <View style={[styles.splitLine, { left: splitX - 0.5 }]} />

          <View
            pointerEvents="none"
            style={[
              styles.handleGlyphWrap,
              {
                left: splitX - HANDLE_SIZE / 2,
                top: '50%',
                marginTop: -HANDLE_SIZE / 2
              }
            ]}
          >
            <Text style={styles.handleGlyph}>‹ ›</Text>
          </View>

          <View style={styles.compareLabels} pointerEvents="none">
            <Text style={styles.compareLabel}>ANTES</Text>
            <Text style={styles.compareLabel}>DESPUES</Text>
          </View>

          <View style={StyleSheet.absoluteFill} {...panResponder.panHandlers} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    borderRadius: radius.xl,
    overflow: 'hidden'
  },
  clipLayer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    borderTopLeftRadius: radius.xl,
    borderBottomLeftRadius: radius.xl
  },
  splitLine: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: '#FFFFFFCC'
  },
  handleGlyphWrap: {
    position: 'absolute',
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center'
  },
  handleGlyph: {
    ...typography.caption,
    color: '#FFFFFFE6',
    letterSpacing: 0,
    textTransform: 'none',
    fontSize: 10,
    lineHeight: 11,
    includeFontPadding: false
  },
  compareLabels: {
    position: 'absolute',
    left: LABEL_INSET_HORIZONTAL,
    right: LABEL_INSET_HORIZONTAL,
    top: LABEL_INSET_TOP,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  compareLabel: {
    ...typography.caption,
    color: '#FFFFFFE6',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    fontSize: 11,
    lineHeight: 14
  }
});

const BeforeAfterViewer = memo(BeforeAfterViewerBase);

export default BeforeAfterViewer;
