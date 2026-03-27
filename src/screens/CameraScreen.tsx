import { router } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { captureRef } from 'react-native-view-shot';
import { useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import StarSlider from '@/components/common/StarSlider';
import ScreenContainer from '@/components/common/ScreenContainer';
import { radius, spacing, typography } from '@/constants/theme';
import { presets } from '@/data/presets';
import { useAppColors } from '@/hooks/useAppColors';
import { getCameraPreviewLayers } from '@/services/cameraPreviewEngine';
import { downloadImageUriOnWeb, ingestUrisToIslandCamLibrary, saveImageToGallery } from '@/services/exportService';
import { pickImageFromGallery } from '@/services/imagePickerService';
import { useEditorStore } from '@/store/editorStore';
import { useUiStore } from '@/store/uiStore';

type CaptureStatus = 'idle' | 'capturing' | 'saving';
type CapturedSize = { width: number; height: number };

export default function CameraScreen() {
  const appColors = useAppColors();
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const selectedPresetId = useEditorStore((state) => state.selectedPresetId);
  const setPresetIntensity = useEditorStore((state) => state.setPresetIntensity);
  const setAdjustments = useEditorStore((state) => state.setAdjustments);
  const resetAdjustments = useEditorStore((state) => state.resetAdjustments);
  const setImageLoading = useEditorStore((state) => state.setImageLoading);
  const setImageIdle = useEditorStore((state) => state.setImageIdle);
  const setImageSuccess = useEditorStore((state) => state.setImageSuccess);
  const appendRecentImages = useEditorStore((state) => state.appendRecentImages);
  const setImageError = useEditorStore((state) => state.setImageError);
  const clearImageError = useEditorStore((state) => state.clearImageError);
  const selectPreset = useEditorStore((state) => state.selectPreset);

  const [cameraPresetId, setCameraPresetId] = useState<string>(selectedPresetId ?? presets[0]?.id ?? '');
  const [status, setStatus] = useState<CaptureStatus>('idle');
  const [capturedUri, setCapturedUri] = useState<string | null>(null);
  const [capturedSize, setCapturedSize] = useState<CapturedSize | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [previewFilterIntensity, setPreviewFilterIntensity] = useState(70);
  const [previewExposure, setPreviewExposure] = useState(0);
  const [previewBrightness, setPreviewBrightness] = useState(0);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const captureNodeRef = useRef<View>(null);

  const selectedPresetName = useMemo(
    () => presets.find((item) => item.id === cameraPresetId)?.name ?? 'PRESET',
    [cameraPresetId]
  );
  const selectedPresetTone = useMemo(
    () => presets.find((item) => item.id === cameraPresetId)?.previewTone ?? '#A4A7AD',
    [cameraPresetId]
  );

  const previewLayers = useMemo(
    () =>
      getCameraPreviewLayers({
        filterIntensity: previewFilterIntensity,
        exposure: previewExposure,
        brightness: previewBrightness
      }),
    [previewBrightness, previewExposure, previewFilterIntensity]
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/');
  };

  const getBakedCaptureUri = async () => {
    if (!capturedUri) {
      return null;
    }

    if (!captureNodeRef.current) {
      return capturedUri;
    }

    try {
      const uri = await captureRef(captureNodeRef, {
        format: 'jpg',
        quality: 1,
        result: 'tmpfile'
      });

      return uri || capturedUri;
    } catch {
      return capturedUri;
    }
  };

  const capturePhoto = async () => {
    if (status !== 'idle') {
      return;
    }

    if (!permission?.granted) {
      const response = await requestPermission();
      if (!response.granted) {
        setMessage('Necesitamos permiso de camara para tomar fotos.');
        return;
      }
    }

    setStatus('capturing');
    setMessage(null);
    clearImageError();

    try {
      const photo = await cameraRef.current?.takePictureAsync({
        quality: 1,
        skipProcessing: false
      });

      if (!photo?.uri) {
        setMessage('No pudimos capturar la foto.');
        setStatus('idle');
        return;
      }

      setCapturedUri(photo.uri);
      setCapturedSize({
        width: Number(photo.width ?? 1),
        height: Number(photo.height ?? 1)
      });
      setStatus('idle');
    } catch {
      setImageError('No pudimos tomar la foto en este momento.');
      setMessage('No pudimos tomar la foto en este momento.');
      setStatus('idle');
    }
  };

  const discardCaptured = () => {
    if (status !== 'idle') {
      return;
    }
    setCapturedUri(null);
    setCapturedSize(null);
    setMessage(null);
  };

  const openCapturedInEditor = async () => {
    if (!capturedUri || status !== 'idle') {
      return;
    }

    selectPreset(cameraPresetId);
    resetAdjustments();
    setPresetIntensity(previewFilterIntensity);
    setAdjustments({
      exposure: previewExposure,
      highlights: previewBrightness
    });
    const persistedUris = await ingestUrisToIslandCamLibrary([capturedUri]);
    const nextUri = persistedUris[0] ?? capturedUri;

    setImageSuccess(nextUri);
    appendRecentImages(persistedUris.length ? persistedUris : [capturedUri]);
    setCapturedUri(null);
    setCapturedSize(null);
    router.replace('/editor');
  };

  const saveCaptured = async () => {
    if (!capturedUri || status !== 'idle') {
      return;
    }

    setStatus('saving');
    setMessage('Procesando foto...');

    const processedUri = await getBakedCaptureUri();
    if (!processedUri) {
      setStatus('idle');
      setMessage('No pudimos procesar la foto.');
      return;
    }

    setMessage(Platform.OS === 'web' ? 'Preparando descarga...' : 'Guardando foto en galeria...');

    const saveResult =
      Platform.OS === 'web'
        ? await downloadImageUriOnWeb(processedUri, `island-cam-camera-${Date.now()}.jpg`)
        : await saveImageToGallery(processedUri);

    setStatus('idle');
    setMessage(saveResult.message);

    if (saveResult.status === 'success') {
      const nextUri = saveResult.uri ?? processedUri;
      appendRecentImages([nextUri]);
      setImageSuccess(nextUri);
      setCapturedUri(null);
      setCapturedSize(null);
    }
  };

  const openGallery = async () => {
    if (status !== 'idle') {
      return;
    }

    setStatus('capturing');
    setMessage(null);
    clearImageError();
    setImageLoading();

    const result = await pickImageFromGallery();

    if (result.status === 'cancelled') {
      setImageIdle();
      setStatus('idle');
      return;
    }

    if (result.status === 'error') {
      setImageError(result.message);
      setMessage(result.message);
      setStatus('idle');
      return;
    }

    selectPreset(cameraPresetId);
    resetAdjustments();
    setPresetIntensity(previewFilterIntensity);
    setAdjustments({
      exposure: previewExposure,
      highlights: previewBrightness
    });
    const persistedUris = await ingestUrisToIslandCamLibrary(result.uris);
    const nextUri = persistedUris[0] ?? result.uri;

    setImageSuccess(nextUri);
    appendRecentImages(persistedUris.length ? persistedUris : result.uris);
    setStatus('idle');
    router.replace('/editor');
  };

  return (
    <ScreenContainer fullBleed>
      <View style={[styles.page, { backgroundColor: appColors.bg }]}>
        <View style={styles.header}>
          <Pressable onPress={handleBack}>
            <Text style={[styles.topAction, { color: appColors.textSecondary }]}>Atras</Text>
          </Pressable>
          <View style={[styles.cameraIcon, { borderColor: appColors.line, backgroundColor: appColors.glassLight }]}>
            <Text style={[styles.cameraIconGlyph, { color: appColors.textPrimary }]}>◉</Text>
          </View>
          <View style={styles.headerPlaceholder} />
        </View>

        <View style={styles.viewfinderShell}>
          <View style={[styles.viewfinder, { borderColor: appColors.line, backgroundColor: appColors.muted }]}>
            {capturedUri ? (
              <>
                <Image source={{ uri: capturedUri }} style={styles.capturedImage} resizeMode="cover" />
                <View
                  pointerEvents="none"
                  style={[
                    styles.livePresetWash,
                    {
                      backgroundColor: selectedPresetTone,
                      opacity: previewLayers.toneOpacity
                    }
                  ]}
                />
                {previewLayers.exposureOpacity > 0 ? (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.liveExposureWash,
                      {
                        backgroundColor: previewLayers.exposureColor,
                        opacity: previewLayers.exposureOpacity
                      }
                    ]}
                  />
                ) : null}
                {previewLayers.brightnessOpacity > 0 ? (
                  <View
                    pointerEvents="none"
                    style={[
                      styles.liveBrightnessWash,
                      {
                        backgroundColor: previewLayers.brightnessColor,
                        opacity: previewLayers.brightnessOpacity
                      }
                    ]}
                  />
                ) : null}
              </>
            ) : (
              <>
                {permission?.granted ? (
                  <>
                    <CameraView ref={cameraRef} style={styles.liveCamera} facing="back" />
                    <View
                      pointerEvents="none"
                      style={[
                        styles.livePresetWash,
                        {
                          backgroundColor: selectedPresetTone,
                          opacity: previewLayers.toneOpacity
                        }
                      ]}
                    />
                    {previewLayers.exposureOpacity > 0 ? (
                      <View
                        pointerEvents="none"
                        style={[
                          styles.liveExposureWash,
                          {
                            backgroundColor: previewLayers.exposureColor,
                            opacity: previewLayers.exposureOpacity
                          }
                        ]}
                      />
                    ) : null}
                    {previewLayers.brightnessOpacity > 0 ? (
                      <View
                        pointerEvents="none"
                        style={[
                          styles.liveBrightnessWash,
                          {
                            backgroundColor: previewLayers.brightnessColor,
                            opacity: previewLayers.brightnessOpacity
                          }
                        ]}
                      />
                    ) : null}
                  </>
                ) : (
                  <View style={styles.permissionBody}>
                    <Text style={[styles.permissionTitle, { color: appColors.textPrimary }]}>Permiso de camara</Text>
                    <Text style={[styles.permissionSubtitle, { color: appColors.textSecondary }]}>
                      Activa la camara para ver preview en vivo.
                    </Text>
                    <Pressable
                      style={[styles.permissionButton, { backgroundColor: appColors.accent }]}
                      onPress={requestPermission}
                    >
                      <Text style={[styles.permissionButtonText, { color: appColors.glassTextOnDark }]}>Permitir camara</Text>
                    </Pressable>
                  </View>
                )}
              </>
            )}

            <View style={styles.overlayTopBar}>
              {capturedUri ? (
                <Pressable
                  onPress={discardCaptured}
                  style={[styles.topIconButton, { backgroundColor: appColors.glassDark, borderColor: appColors.glassBorder }]}
                  disabled={status !== 'idle'}
                >
                  <Text style={[styles.topIconButtonText, { color: appColors.glassTextOnDark }]}>✕</Text>
                </Pressable>
              ) : (
                <View style={styles.topIconSpacer} />
              )}

              <View style={styles.overlayNamePill}>
                <Text style={styles.overlayName} numberOfLines={1}>
                  {selectedPresetName}
                </Text>
              </View>

              {capturedUri ? (
                <Pressable
                  onPress={saveCaptured}
                  style={[styles.topIconButton, { backgroundColor: appColors.glassDark, borderColor: appColors.glassBorder }]}
                  disabled={status !== 'idle'}
                >
                  <Text style={[styles.topIconButtonText, { color: appColors.glassTextOnDark }]}>✓</Text>
                </Pressable>
              ) : (
                <View style={styles.topIconSpacer} />
              )}
            </View>

            {!capturedUri ? (
              <View style={styles.overlayBottom}>
                <View style={styles.overlayBottomHeader}>
                  <Pressable
                    style={[
                      styles.overlayCustomizeButton,
                      {
                        backgroundColor: appColors.glassLight,
                        borderColor: appColors.glassBorder
                      }
                    ]}
                    onPress={() => setControlsVisible((prev) => !prev)}
                  >
                    <Text style={[styles.overlayCustomizeText, { color: appColors.textPrimary }]}>
                      {controlsVisible ? 'Ocultar ajustes' : 'Personalizar filtro'}
                    </Text>
                  </Pressable>
                  <Text style={styles.overlayLiveValues}>
                    I {Math.round(previewFilterIntensity)} · E {Math.round(previewExposure)} · B {Math.round(previewBrightness)}
                  </Text>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetRow}>
                  {presets.map((item) => {
                    const active = item.id === cameraPresetId;
                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => setCameraPresetId(item.id)}
                        style={[styles.presetChip, active && styles.presetChipActive]}
                      >
                        <Text numberOfLines={1} style={[styles.presetChipText, active && styles.presetChipTextActive]}>
                          {item.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : (
              <View style={styles.overlayCaptured}>
                <Pressable
                  style={[styles.capturedActionButton, { backgroundColor: appColors.glassDark, borderColor: appColors.glassBorder }]}
                  onPress={openCapturedInEditor}
                  disabled={status !== 'idle'}
                >
                  <Text style={[styles.capturedActionText, { color: appColors.glassTextOnDark }]}>Foto lista · Editar</Text>
                </Pressable>
              </View>
            )}

            {!capturedUri && controlsVisible ? (
              <View
                style={[
                  styles.floatingControlsCard,
                  {
                    backgroundColor: isDarkMode ? 'rgba(20, 20, 20, 0.44)' : 'rgba(255, 255, 255, 0.46)',
                    borderColor: appColors.glassBorder
                  }
                ]}
              >
                <Text style={[styles.floatingControlsTitle, { color: appColors.textPrimary }]}>Personaliza el filtro</Text>

                <View style={styles.floatingSliderBlock}>
                  <View style={styles.floatingSliderHeader}>
                    <Text style={[styles.floatingSliderLabel, { color: appColors.textPrimary }]}>Intensidad</Text>
                    <Text style={[styles.floatingSliderValue, { color: appColors.textSecondary }]}>
                      {Math.round(previewFilterIntensity)}
                    </Text>
                  </View>
                  <StarSlider
                    starColor={appColors.textPrimary}
                    value={previewFilterIntensity}
                    onValueChange={setPreviewFilterIntensity}
                    minimumValue={0}
                    maximumValue={100}
                    step={1}
                    minimumTrackTintColor={appColors.textPrimary}
                    maximumTrackTintColor={appColors.line}
                  />
                </View>

                <View style={styles.floatingSliderBlock}>
                  <View style={styles.floatingSliderHeader}>
                    <Text style={[styles.floatingSliderLabel, { color: appColors.textPrimary }]}>Exposicion</Text>
                    <Text style={[styles.floatingSliderValue, { color: appColors.textSecondary }]}>
                      {Math.round(previewExposure)}
                    </Text>
                  </View>
                  <StarSlider
                    starColor={appColors.textPrimary}
                    value={previewExposure}
                    onValueChange={setPreviewExposure}
                    minimumValue={-100}
                    maximumValue={100}
                    step={1}
                    minimumTrackTintColor={appColors.textPrimary}
                    maximumTrackTintColor={appColors.line}
                  />
                </View>

                <View style={styles.floatingSliderBlock}>
                  <View style={styles.floatingSliderHeader}>
                    <Text style={[styles.floatingSliderLabel, { color: appColors.textPrimary }]}>Brillo</Text>
                    <Text style={[styles.floatingSliderValue, { color: appColors.textSecondary }]}>
                      {Math.round(previewBrightness)}
                    </Text>
                  </View>
                  <StarSlider
                    starColor={appColors.textPrimary}
                    value={previewBrightness}
                    onValueChange={setPreviewBrightness}
                    minimumValue={-100}
                    maximumValue={100}
                    step={1}
                    minimumTrackTintColor={appColors.textPrimary}
                    maximumTrackTintColor={appColors.line}
                  />
                </View>

                <Pressable
                  style={[styles.floatingCloseButton, { backgroundColor: appColors.accent }]}
                  onPress={() => setControlsVisible(false)}
                >
                  <Text style={[styles.floatingCloseText, { color: appColors.glassTextOnDark }]}>Listo</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.actions}>
          {!capturedUri ? (
            <>
              <Pressable
                style={[styles.primaryButton, { backgroundColor: appColors.accent }, status !== 'idle' && styles.disabled]}
                onPress={capturePhoto}
                disabled={status !== 'idle'}
              >
                <Text style={[styles.primaryButtonText, { color: appColors.glassTextOnDark }]}>
                  {status === 'capturing' ? 'Capturando...' : 'Tomar foto'}
                </Text>
              </Pressable>

              <Pressable
                style={[
                  styles.secondaryButton,
                  styles.glassButton,
                  { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight },
                  status !== 'idle' && styles.disabled
                ]}
                onPress={openGallery}
                disabled={status !== 'idle'}
              >
                <Text style={[styles.secondaryButtonText, { color: appColors.textPrimary }]}>Seleccionar de galeria</Text>
              </Pressable>
            </>
          ) : null}
        </View>

        {message ? <Text style={[styles.message, { color: appColors.textSecondary }]}>{message}</Text> : null}
      </View>

      {capturedUri && capturedSize ? (
        <View style={styles.captureNodeWrap} pointerEvents="none">
          <View
            ref={captureNodeRef}
            collapsable={false}
            style={[styles.captureNode, { aspectRatio: capturedSize.width / Math.max(1, capturedSize.height) }]}
          >
            <Image source={{ uri: capturedUri }} style={styles.captureNodeImage} resizeMode="cover" />
            <View
              style={[
                styles.captureNodeLayer,
                {
                  backgroundColor: selectedPresetTone,
                  opacity: previewLayers.toneOpacity
                }
              ]}
            />
            {previewLayers.exposureOpacity > 0 ? (
              <View
                style={[
                  styles.captureNodeLayer,
                  {
                    backgroundColor: previewLayers.exposureColor,
                    opacity: previewLayers.exposureOpacity
                  }
                ]}
              />
            ) : null}
            {previewLayers.brightnessOpacity > 0 ? (
              <View
                style={[
                  styles.captureNodeLayer,
                  {
                    backgroundColor: previewLayers.brightnessColor,
                    opacity: previewLayers.brightnessOpacity
                  }
                ]}
              />
            ) : null}
          </View>
        </View>
      ) : null}

    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  topAction: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  headerPlaceholder: {
    width: 34
  },
  cameraIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  cameraIconGlyph: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 14,
    letterSpacing: 0,
    color: '#121212'
  },
  viewfinderShell: {
    flex: 1,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md
  },
  viewfinder: {
    flex: 1,
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 0.5,
    position: 'relative'
  },
  capturedImage: {
    width: '100%',
    height: '100%'
  },
  liveCamera: {
    width: '100%',
    height: '100%'
  },
  livePresetWash: {
    ...StyleSheet.absoluteFillObject
  },
  liveExposureWash: {
    ...StyleSheet.absoluteFillObject
  },
  liveBrightnessWash: {
    ...StyleSheet.absoluteFillObject
  },
  permissionBody: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs
  },
  permissionTitle: {
    ...typography.section,
    fontSize: 20,
    lineHeight: 24
  },
  permissionSubtitle: {
    ...typography.caption,
    textTransform: 'none',
    letterSpacing: 0.6
  },
  permissionButton: {
    marginTop: spacing.sm,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm
  },
  permissionButtonText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  },
  overlayTopBar: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs
  },
  topIconButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  topIconSpacer: {
    width: 36,
    height: 36
  },
  topIconButtonText: {
    ...typography.caption,
    fontSize: 15,
    lineHeight: 15,
    letterSpacing: 0,
    textTransform: 'none'
  },
  overlayNamePill: {
    flex: 1,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(10, 10, 10, 0.42)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  overlayName: {
    ...typography.caption,
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  overlayBottom: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: 'rgba(18, 18, 18, 0.34)',
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm
  },
  overlayBottomHeader: {
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm
  },
  overlayCustomizeButton: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  overlayCustomizeText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    fontWeight: '600'
  },
  overlayLiveValues: {
    ...typography.caption,
    color: 'rgba(255,255,255,0.82)',
    textTransform: 'uppercase',
    letterSpacing: 0.6
  },
  overlayCaptured: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md
  },
  capturedActionButton: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  capturedActionText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  },
  presetRow: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingRight: spacing.xl
  },
  presetChip: {
    minWidth: 108,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 0.5,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm
  },
  presetChipActive: {
    borderColor: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.22)'
  },
  presetChipText: {
    ...typography.caption,
    color: '#F2F4F7',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    textAlign: 'center',
    maxWidth: 100
  },
  presetChipTextActive: {
    color: '#FFFFFF'
  },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: spacing.sm
  },
  primaryButton: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg
  },
  primaryButtonText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center'
  },
  secondaryButton: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md
  },
  secondaryButtonText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1
  },
  glassButton: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 2
  },
  disabled: {
    opacity: 0.5
  },
  message: {
    ...typography.caption,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    textAlign: 'center',
    letterSpacing: 0.8,
    textTransform: 'none'
  },
  captureNodeWrap: {
    position: 'absolute',
    left: -4000,
    top: -4000
  },
  captureNode: {
    width: 1080,
    borderRadius: 0,
    overflow: 'hidden'
  },
  captureNodeImage: {
    width: '100%',
    height: '100%'
  },
  captureNodeLayer: {
    ...StyleSheet.absoluteFillObject
  },
  floatingControlsCard: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: 122,
    borderRadius: radius.lg,
    borderWidth: 0.5,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm
  },
  floatingControlsTitle: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.xs,
    fontWeight: '700'
  },
  floatingSliderBlock: {
    marginBottom: spacing.xs
  },
  floatingSliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  floatingSliderLabel: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.9,
    fontWeight: '600'
  },
  floatingSliderValue: {
    ...typography.caption,
    letterSpacing: 0.8,
    fontWeight: '600'
  },
  floatingCloseButton: {
    marginTop: spacing.xs,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm
  },
  floatingCloseText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700'
  }
});
