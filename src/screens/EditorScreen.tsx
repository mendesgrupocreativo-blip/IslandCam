import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import AdjustmentsPanel from '@/components/editor/AdjustmentsPanel';
import EditorBottomPanel from '@/components/editor/EditorBottomPanel';
import EditorHeader from '@/components/editor/EditorHeader';
import ImageCanvas from '@/components/editor/ImageCanvas';
import { spacing, typography } from '@/constants/theme';
import { presets } from '@/data/presets';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';
import { useUiStore } from '@/store/uiStore';
import { EditorAdjustments, GrainType, HslAdjustments, HslGroup } from '@/types/editor';
import { LutId } from '@/types/lut';

type EditorSnapshot = {
  selectedPresetId: string | null;
  selectedLutId: LutId;
  presetIntensity: number;
  adjustments: EditorAdjustments;
  hslAdjustments: HslAdjustments;
  grainType: GrainType;
};

const HSL_GROUPS: HslGroup[] = ['red', 'orange', 'yellow', 'green', 'aqua', 'blue', 'purple', 'magenta'];

const cloneHslAdjustments = (hsl: HslAdjustments): HslAdjustments => ({
  red: { ...hsl.red },
  orange: { ...hsl.orange },
  yellow: { ...hsl.yellow },
  green: { ...hsl.green },
  aqua: { ...hsl.aqua },
  blue: { ...hsl.blue },
  purple: { ...hsl.purple },
  magenta: { ...hsl.magenta }
});

export default function EditorScreen() {
  const appColors = useAppColors();
  const activeTab = useEditorStore((state) => state.activeTab);
  const selectedPresetId = useEditorStore((state) => state.selectedPresetId);
  const selectedLutId = useEditorStore((state) => state.selectedLutId);
  const presetIntensity = useEditorStore((state) => state.presetIntensity);
  const image = useEditorStore((state) => state.image);
  const recentImages = useEditorStore((state) => state.recentImages);
  const adjustments = useEditorStore((state) => state.adjustments);
  const hslAdjustments = useEditorStore((state) => state.hslAdjustments);
  const grainType = useEditorStore((state) => state.grainType);
  const setActiveTab = useEditorStore((state) => state.setActiveTab);
  const selectPreset = useEditorStore((state) => state.selectPreset);
  const setSelectedLut = useEditorStore((state) => state.setSelectedLut);
  const setPresetIntensity = useEditorStore((state) => state.setPresetIntensity);
  const setAdjustments = useEditorStore((state) => state.setAdjustments);
  const setGrainType = useEditorStore((state) => state.setGrainType);
  const setHslAdjustment = useEditorStore((state) => state.setHslAdjustment);
  const saveRecipeForUri = useEditorStore((state) => state.saveRecipeForUri);

  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const toggleDarkMode = useUiStore((state) => state.toggleDarkMode);
  const [showExitPrompt, setShowExitPrompt] = useState(false);
  const [previewHeight, setPreviewHeight] = useState(0);
  const initialSnapshotRef = useRef<{ uri: string; snapshot: EditorSnapshot } | null>(null);

  const createCurrentSnapshot = (): EditorSnapshot => ({
    selectedPresetId,
    selectedLutId,
    presetIntensity,
    adjustments: { ...adjustments },
    hslAdjustments: cloneHslAdjustments(hslAdjustments),
    grainType
  });

  const applySnapshot = (snapshot: EditorSnapshot) => {
    if (snapshot.selectedPresetId) {
      selectPreset(snapshot.selectedPresetId);
    }

    setSelectedLut(snapshot.selectedLutId);
    setPresetIntensity(snapshot.presetIntensity);
    setAdjustments(snapshot.adjustments);
    setGrainType(snapshot.grainType);

    HSL_GROUPS.forEach((group) => {
      setHslAdjustment(group, 'hue', snapshot.hslAdjustments[group].hue);
      setHslAdjustment(group, 'saturation', snapshot.hslAdjustments[group].saturation);
      setHslAdjustment(group, 'luminance', snapshot.hslAdjustments[group].luminance);
    });
  };

  useEffect(() => {
    if (!image.uri) {
      initialSnapshotRef.current = null;
      return;
    }

    if (initialSnapshotRef.current?.uri === image.uri) {
      return;
    }

    initialSnapshotRef.current = {
      uri: image.uri,
      snapshot: createCurrentSnapshot()
    };
  }, [image.uri]);

  const handleBackRequest = () => {
    if (!image.uri) {
      router.replace(recentImages.length ? '/library' : '/');
      return;
    }

    setShowExitPrompt(true);
  };

  const handleSaveChangesAndBack = () => {
    if (image.uri) {
      saveRecipeForUri(image.uri);
      initialSnapshotRef.current = {
        uri: image.uri,
        snapshot: createCurrentSnapshot()
      };
    }

    setShowExitPrompt(false);
    router.replace('/library');
  };

  const handleDiscardChangesAndBack = () => {
    if (image.uri && initialSnapshotRef.current?.uri === image.uri) {
      applySnapshot(initialSnapshotRef.current.snapshot);
      saveRecipeForUri(image.uri);
    }

    setShowExitPrompt(false);
    router.replace('/library');
  };

  const handlePreviewLayout = (event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;
    if (!nextHeight || Math.abs(nextHeight - previewHeight) < 1) {
      return;
    }
    setPreviewHeight(nextHeight);
  };

  return (
    <ScreenContainer contentStyle={styles.screenContent}>
      <EditorHeader title="Editor" isDarkMode={isDarkMode} onToggleTheme={toggleDarkMode} onBackPress={handleBackRequest} />

      <View style={styles.body}>
        <View style={styles.previewArea} onLayout={handlePreviewLayout}>
          <View style={styles.canvasRegion}>
            <ImageCanvas maxHeight={previewHeight} />
          </View>
        </View>

        <EditorBottomPanel
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          presets={presets}
          selectedPresetId={selectedPresetId}
          onSelectPreset={selectPreset}
          imageUri={image.uri}
          presetIntensity={presetIntensity}
          onChangePresetIntensity={setPresetIntensity}
          onPressUpgrade={() => router.push('/premium')}
          onPressSave={() => router.push('/export')}
        >
          <AdjustmentsPanel activeTab={activeTab} />
        </EditorBottomPanel>
      </View>

      {showExitPrompt ? (
        <View style={styles.exitSheetRoot}>
          <Pressable style={styles.exitSheetBackdrop} onPress={() => setShowExitPrompt(false)} />
          <View style={[styles.exitSheetCard, { backgroundColor: appColors.surface, borderColor: appColors.line }]}>
            <View style={[styles.exitSheetHandle, { backgroundColor: appColors.line }]} />
            <Text style={[styles.exitTitle, { color: appColors.textPrimary }]}>Salir del editor</Text>
            <Text style={[styles.exitBody, { color: appColors.textSecondary }]}>
              Elige si quieres guardar cambios, descartarlos o seguir editando.
            </Text>

            <View style={styles.exitActions}>
              <Pressable style={[styles.exitPrimaryButton, { backgroundColor: appColors.accent }]} onPress={handleSaveChangesAndBack}>
                <Text style={[styles.exitPrimaryText, { color: appColors.glassTextOnDark }]}>Guardar cambios</Text>
              </Pressable>

              <Pressable
                style={[styles.exitSecondaryButton, { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight }]}
                onPress={handleDiscardChangesAndBack}
              >
                <Text style={[styles.exitSecondaryText, { color: appColors.textPrimary }]}>Descartar cambios</Text>
              </Pressable>

              <Pressable style={styles.exitGhostButton} onPress={() => setShowExitPrompt(false)}>
                <Text style={[styles.exitGhostText, { color: appColors.textSecondary }]}>Cancelar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm
  },
  body: {
    flex: 1,
    minHeight: 0
  },
  previewArea: {
    flex: 1,
    minHeight: 0,
    justifyContent: 'center',
    paddingBottom: spacing.xs
  },
  canvasRegion: {
    width: '100%',
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  exitSheetRoot: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 30,
    justifyContent: 'flex-end'
  },
  exitSheetBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.26)'
  },
  exitSheetCard: {
    borderWidth: 0.5,
    borderBottomWidth: 0,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3
  },
  exitSheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: spacing.sm
  },
  exitTitle: {
    ...typography.section,
    textAlign: 'center',
    marginBottom: spacing.xs
  },
  exitBody: {
    ...typography.caption,
    textTransform: 'none',
    letterSpacing: 0.6,
    textAlign: 'center',
    lineHeight: 16
  },
  exitActions: {
    marginTop: spacing.md,
    gap: spacing.sm
  },
  exitPrimaryButton: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm
  },
  exitPrimaryText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  },
  exitSecondaryButton: {
    borderRadius: 999,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm
  },
  exitSecondaryText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  exitGhostButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs
  },
  exitGhostText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1
  }
});
