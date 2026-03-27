import { router } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import AdjustmentsPanel from '@/components/editor/AdjustmentsPanel';
import EditorHeader from '@/components/editor/EditorHeader';
import EditorTabs from '@/components/editor/EditorTabs';
import ImageCanvas from '@/components/editor/ImageCanvas';
import IntensitySlider from '@/components/editor/IntensitySlider';
import PresetCarousel from '@/components/editor/PresetCarousel';
import ProcessedPhoto from '@/components/editor/ProcessedPhoto';
import { spacing, typography } from '@/constants/theme';
import { presets } from '@/data/presets';
import { useAppColors } from '@/hooks/useAppColors';
import { useImageAspectRatio } from '@/hooks/useImageAspectRatio';
import {
  downloadEditedImageOnWeb,
  downloadImageUriOnWeb,
  ingestUrisToIslandCamLibrary,
  saveImageToGallery
} from '@/services/exportService';
import { pickImageFromGallery } from '@/services/imagePickerService';
import { useEditorStore } from '@/store/editorStore';
import { useUiStore } from '@/store/uiStore';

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
  const setPresetIntensity = useEditorStore((state) => state.setPresetIntensity);
  const setImageLoading = useEditorStore((state) => state.setImageLoading);
  const setImageIdle = useEditorStore((state) => state.setImageIdle);
  const setImageSuccess = useEditorStore((state) => state.setImageSuccess);
  const appendRecentImages = useEditorStore((state) => state.appendRecentImages);
  const setCurrentRecipeForUris = useEditorStore((state) => state.setCurrentRecipeForUris);
  const saveRecipeForUri = useEditorStore((state) => state.saveRecipeForUri);
  const setImageError = useEditorStore((state) => state.setImageError);
  const clearImageError = useEditorStore((state) => state.clearImageError);

  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const toggleDarkMode = useUiStore((state) => state.toggleDarkMode);
  const [showExitPrompt, setShowExitPrompt] = useState(false);
  const [saveOnExit, setSaveOnExit] = useState(true);
  const [isSavingExit, setIsSavingExit] = useState(false);
  const [exitMessage, setExitMessage] = useState<string | null>(null);
  const captureNodeRef = useRef<View>(null);
  const imageAspectRatio = useImageAspectRatio(image.uri);
  const selectedTone = presets.find((item) => item.id === selectedPresetId)?.previewTone ?? '#E8E5DF';

  useEffect(() => {
    if (!image.uri) {
      return;
    }

    const timeout = setTimeout(() => {
      saveRecipeForUri(image.uri!);
    }, 120);

    return () => clearTimeout(timeout);
  }, [
    adjustments,
    grainType,
    hslAdjustments,
    image.uri,
    presetIntensity,
    saveRecipeForUri,
    selectedLutId,
    selectedPresetId
  ]);

  const importActionLabel = useMemo(() => {
    if (image.status === 'loading') {
      return 'Importando...';
    }

    if (image.status === 'loaded' && image.uri) {
      return 'Reemplazar foto(s)';
    }

    if (image.status === 'error') {
      return 'Reintentar importacion';
    }

    return 'Importar foto(s)';
  }, [image.status, image.uri]);

  const handleImportImage = async () => {
    if (image.status === 'loading') {
      return;
    }

    clearImageError();
    setImageLoading();

    const result = await pickImageFromGallery();

    if (result.status === 'cancelled') {
      setImageIdle();
      return;
    }

    if (result.status === 'error') {
      setImageError(result.message);
      return;
    }

    const persistedUris = await ingestUrisToIslandCamLibrary(result.uris);
    const nextUri = persistedUris[0] ?? result.uri;

    setImageSuccess(nextUri);
    appendRecentImages(persistedUris.length ? persistedUris : result.uris);
  };

  const handleBackRequest = () => {
    if (!image.uri) {
      router.replace(recentImages.length ? '/library' : '/');
      return;
    }

    setExitMessage(null);
    setShowExitPrompt(true);
  };

  const saveCurrentEditToGallery = async () => {
    if (!captureNodeRef.current || !image.uri) {
      return { status: 'error' as const, message: 'No hay contenido para guardar.' };
    }

    if (Platform.OS === 'web') {
      const editedResult = await downloadEditedImageOnWeb({
        uri: image.uri,
        filename: `island-cam-${Date.now()}.jpg`,
        adjustments,
        hslAdjustments,
        grainType,
        selectedPresetId,
        presetIntensity
      });

      if (editedResult.status === 'success') {
        if (editedResult.uri) {
          appendRecentImages([editedResult.uri]);
          setCurrentRecipeForUris([editedResult.uri]);
        }
        return editedResult;
      }

      const fallbackResult = await downloadImageUriOnWeb(image.uri, `island-cam-original-${Date.now()}.jpg`);
      if (fallbackResult.status === 'success' && fallbackResult.uri) {
        appendRecentImages([fallbackResult.uri]);
        setCurrentRecipeForUris([fallbackResult.uri]);
      }
      return fallbackResult;
    }

    try {
      const captureUri = await captureRef(captureNodeRef, {
        format: 'jpg',
        quality: 1,
        result: 'tmpfile'
      });

      const saveResult = await saveImageToGallery(captureUri);
      if (saveResult.status === 'success' && saveResult.uri) {
        appendRecentImages([saveResult.uri]);
        setCurrentRecipeForUris([saveResult.uri]);
      }
      return saveResult;
    } catch {
      return { status: 'error' as const, message: 'No pudimos guardar la imagen editada.' };
    }
  };

  const runExitFlow = async (target: 'library' | 'camera', skipSave = false) => {
    if (isSavingExit) {
      return;
    }

    setExitMessage(null);

    if (image.uri) {
      saveRecipeForUri(image.uri);
    }

    if (!skipSave && saveOnExit && image.uri) {
      setIsSavingExit(true);
      const saveResult = await saveCurrentEditToGallery();
      setIsSavingExit(false);

      if (saveResult.status !== 'success') {
        setExitMessage(saveResult.message);
        return;
      }
    }

    setShowExitPrompt(false);

    if (target === 'camera') {
      router.replace('/camera');
      return;
    }

    router.replace('/library');
  };

  return (
    <ScreenContainer>
      <EditorHeader title="Editor" isDarkMode={isDarkMode} onToggleTheme={toggleDarkMode} onBackPress={handleBackRequest} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <ImageCanvas />
        <View style={styles.canvasActions}>
          <Pressable onPress={handleImportImage} disabled={image.status === 'loading'}>
            <Text style={[styles.canvasActionText, { color: appColors.textPrimary }]}>{importActionLabel}</Text>
          </Pressable>
        </View>

        <EditorTabs activeTab={activeTab} onChangeTab={setActiveTab} />

        {activeTab === 'Presets' ? (
          <>
            <PresetCarousel
              presets={presets}
              selectedPresetId={selectedPresetId}
              onSelectPreset={selectPreset}
              imageUri={image.uri}
            />
            <IntensitySlider value={presetIntensity} onChange={setPresetIntensity} />
          </>
        ) : (
          <AdjustmentsPanel activeTab={activeTab} />
        )}
      </ScrollView>

      <View style={styles.captureNodeWrap} pointerEvents="none">
        <View ref={captureNodeRef} collapsable={false} style={[styles.captureNode, { aspectRatio: imageAspectRatio }]}>
          <ProcessedPhoto
            imageUri={image.uri}
            tone={selectedTone}
            aspectRatio={imageAspectRatio}
            adjustments={adjustments}
            hslAdjustments={hslAdjustments}
            selectedPresetId={selectedPresetId}
            selectedLutId={selectedLutId}
            presetIntensity={presetIntensity}
            grainType={grainType}
            placeholderText="Importa una fotografia"
          />
        </View>
      </View>

      <View style={[styles.footer, { borderTopColor: appColors.line }]}>
        <Pressable style={styles.footerTextButton} onPress={() => router.push('/premium')}>
          <Text style={[styles.footerText, { color: appColors.textSecondary }]}>Subir a Pro</Text>
        </Pressable>
        <Pressable style={styles.footerTextButton} onPress={() => router.push('/export')}>
          <Text style={[styles.footerText, { color: appColors.textSecondary }]}>Exportar</Text>
        </Pressable>
      </View>

      <Modal transparent visible={showExitPrompt} animationType="slide" onRequestClose={() => setShowExitPrompt(false)}>
        <View style={styles.exitSheetRoot}>
          <Pressable style={styles.exitSheetBackdrop} onPress={() => setShowExitPrompt(false)} disabled={isSavingExit} />
          <View style={[styles.exitSheetCard, { backgroundColor: appColors.surface, borderColor: appColors.line }]}>
            <View style={[styles.exitSheetHandle, { backgroundColor: appColors.line }]} />
            <Text style={[styles.exitTitle, { color: appColors.textPrimary }]}>Salir del editor</Text>
            <Text style={[styles.exitBody, { color: appColors.textSecondary }]}>Tu contenido puede guardarse en la biblioteca de Island Cam y en tu galeria.</Text>

            <View style={styles.switchRow}>
              <Text style={[styles.switchLabel, { color: appColors.textSecondary }]}>Guardar tambien en galeria</Text>
              <Switch value={saveOnExit} onValueChange={setSaveOnExit} disabled={isSavingExit} />
            </View>

            <View style={styles.exitActions}>
              <Pressable
                style={[styles.exitPrimaryButton, { backgroundColor: appColors.accent }, isSavingExit && styles.exitDisabled]}
                onPress={() => runExitFlow('library')}
                disabled={isSavingExit}
              >
                <Text style={[styles.exitPrimaryText, { color: appColors.glassTextOnDark }]}> 
                  {isSavingExit ? 'Guardando...' : saveOnExit ? 'Guardar y salir' : 'Ir a biblioteca'}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.exitSecondaryButton,
                  { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight },
                  isSavingExit && styles.exitDisabled
                ]}
                onPress={() => runExitFlow('camera')}
                disabled={isSavingExit}
              >
                <Text style={[styles.exitSecondaryText, { color: appColors.textPrimary }]}>Seguir tomando fotos</Text>
              </Pressable>

              <Pressable
                style={[styles.exitGhostButton, isSavingExit && styles.exitDisabled]}
                onPress={() => runExitFlow('library', true)}
                disabled={isSavingExit}
              >
                <Text style={[styles.exitGhostText, { color: appColors.textSecondary }]}>Salir sin guardar</Text>
              </Pressable>

              <Pressable style={styles.exitGhostButton} onPress={() => setShowExitPrompt(false)} disabled={isSavingExit}>
                <Text style={[styles.exitGhostText, { color: appColors.textSecondary }]}>Seguir editando</Text>
              </Pressable>
            </View>

            {exitMessage ? <Text style={[styles.exitMessage, { color: appColors.textSecondary }]}>{exitMessage}</Text> : null}
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: spacing.md
  },
  exitSheetRoot: {
    flex: 1,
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
  switchRow: {
    marginTop: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  switchLabel: {
    ...typography.caption,
    textTransform: 'none',
    letterSpacing: 0.7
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
  },
  exitDisabled: {
    opacity: 0.55
  },
  exitMessage: {
    ...typography.caption,
    textTransform: 'none',
    letterSpacing: 0.4,
    marginTop: spacing.xs,
    textAlign: 'center'
  },
  canvasActions: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    alignItems: 'center'
  },
  canvasActionText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.3
  },
  captureNodeWrap: {
    position: 'absolute',
    left: -4000,
    top: -4000
  },
  captureNode: {
    width: 1080
  },
  footer: {
    borderTopWidth: 0.5,
    paddingTop: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  footerTextButton: {
    paddingVertical: spacing.xs,
    paddingHorizontal: 0
  },
  footerText: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  }
});
