import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Image, ImageBackground, Pressable, StyleSheet, Text, View } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import { radius, spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { ingestUrisToIslandCamLibrary, loadIslandCamGalleryUris } from '@/services/exportService';
import { pickImageFromGallery } from '@/services/imagePickerService';
import { useEditorStore } from '@/store/editorStore';
import { useUiStore } from '@/store/uiStore';

const MARKETING_LINE = 'El color del Caribe en tu camara.';
const INTRO_END_MS = 2500;
const INTRO_TYPING_MS = 90;
const HOME_BACKGROUND_IMAGE = require('../../assets/images/home-backdrop.jpg');

export default function HomeScreen() {
  const appColors = useAppColors();
  const isDarkMode = useUiStore((state) => state.isDarkMode);

  const setImageLoading = useEditorStore((state) => state.setImageLoading);
  const setImageIdle = useEditorStore((state) => state.setImageIdle);
  const setImageSuccess = useEditorStore((state) => state.setImageSuccess);
  const appendRecentImages = useEditorStore((state) => state.appendRecentImages);
  const removeRecentImage = useEditorStore((state) => state.removeRecentImage);
  const openRecentImage = useEditorStore((state) => state.openRecentImage);
  const setImageError = useEditorStore((state) => state.setImageError);
  const clearImageError = useEditorStore((state) => state.clearImageError);
  const recentImages = useEditorStore((state) => state.recentImages);

  const [showIntro, setShowIntro] = useState(true);
  const [typedMarketing, setTypedMarketing] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    loadIslandCamGalleryUris().then((uris) => {
      if (!mounted || uris.length === 0) {
        return;
      }

      appendRecentImages(uris);
    });

    return () => {
      mounted = false;
    };
  }, [appendRecentImages]);

  useEffect(() => {
    setShowIntro(true);
    setTypedMarketing('');
    let index = 0;
    const typingTimer = setInterval(() => {
      index += 1;
      setTypedMarketing(MARKETING_LINE.slice(0, index));

      if (index >= MARKETING_LINE.length) {
        clearInterval(typingTimer);
      }
    }, INTRO_TYPING_MS);

    const finishTimer = setTimeout(() => {
      setShowIntro(false);
    }, INTRO_END_MS);

    return () => {
      clearInterval(typingTimer);
      clearTimeout(finishTimer);
    };
  }, []);

  const previewUris = useMemo(() => recentImages.slice(0, 18), [recentImages]);
  const previewSlots = useMemo(() => {
    const slots: Array<string | null> = [...previewUris];
    while (slots.length < 18) {
      slots.push(null);
    }
    return slots;
  }, [previewUris]);

  const stageOverlay = isDarkMode ? 'rgba(8, 10, 9, 0.35)' : 'rgba(255, 255, 255, 0.35)';
  const modalSurface = isDarkMode ? 'rgba(18, 22, 20, 0.52)' : 'rgba(255, 255, 255, 0.42)';
  const modalBorder = isDarkMode ? 'rgba(255, 255, 255, 0.24)' : 'rgba(18, 18, 18, 0.16)';

  const handleImportGallery = async () => {
    setFeedback(null);
    clearImageError();
    setImageLoading();

    const result = await pickImageFromGallery();

    if (result.status === 'cancelled') {
      setImageIdle();
      return;
    }

    if (result.status === 'error') {
      setImageError(result.message);
      setFeedback(result.message);
      return;
    }

    const persistedUris = await ingestUrisToIslandCamLibrary(result.uris);
    const nextUri = persistedUris[0] ?? result.uri;

    setImageSuccess(nextUri);
    appendRecentImages(persistedUris.length ? persistedUris : result.uris);
    router.push('/editor');
  };

  const handleOpenRecent = (uri: string) => {
    openRecentImage(uri);
    router.push('/editor');
  };

  if (showIntro) {
    return (
      <ScreenContainer fullBleed safeEdges={['left', 'right']}>
        <View style={[styles.introPage, { backgroundColor: '#FFFFFF' }]}>
          <View style={styles.introCenter}>
            <Text style={styles.introLogo}>IslaCam</Text>
            <Text style={styles.introSubtitle}>Edita fotos y haz foto</Text>
            <Text style={styles.introMarketing}>
              {typedMarketing}
              <Text style={styles.introCursor}>|</Text>
            </Text>
          </View>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer fullBleed safeEdges={['left', 'right']}>
      <View style={[styles.stagePage, { backgroundColor: appColors.bg }]}>
        <ImageBackground source={HOME_BACKGROUND_IMAGE} style={styles.stageBackground} resizeMode="cover">
          <View style={[styles.stageBackdropOverlay, { backgroundColor: stageOverlay }]} />

          <View style={styles.stageCenter}>
            <View
              style={[
                styles.libraryModal,
                {
                  backgroundColor: modalSurface,
                  borderColor: modalBorder
                }
              ]}
            >
              <View style={styles.libraryHeader}>
                <Text style={[styles.libraryTitle, { color: '#121212' }]}>Biblioteca Island Cam</Text>
                <Pressable onPress={() => router.push('/library')}>
                  <Text style={[styles.libraryAction, { color: '#121212' }]}>Ver todo</Text>
                </Pressable>
              </View>

              <View style={styles.previewGrid}>
                {previewSlots.map((uri, index) => (
                  <View key={`slot-${index}`} style={styles.previewCellWrap}>
                    {uri ? (
                      <>
                        <Pressable style={styles.previewCell} onPress={() => handleOpenRecent(uri)}>
                          <Image source={{ uri }} style={styles.previewImage} resizeMode="cover" />
                        </Pressable>
                        <Pressable
                          style={[
                            styles.deleteBadge,
                            { backgroundColor: appColors.glassDark, borderColor: appColors.glassBorder }
                          ]}
                          onPress={() => removeRecentImage(uri)}
                        >
                          <View style={styles.deleteGlyph}>
                            <View
                              style={[
                                styles.deleteGlyphLine,
                                { backgroundColor: appColors.glassTextOnDark, transform: [{ rotate: '45deg' }] }
                              ]}
                            />
                            <View
                              style={[
                                styles.deleteGlyphLine,
                                { backgroundColor: appColors.glassTextOnDark, transform: [{ rotate: '-45deg' }] }
                              ]}
                            />
                          </View>
                        </Pressable>
                      </>
                    ) : (
                      <View style={[styles.previewCell, { backgroundColor: appColors.muted, borderColor: appColors.line }]} />
                    )}
                  </View>
                ))}
              </View>
            </View>

            <View
              style={[
                styles.actionsModal,
                {
                  backgroundColor: modalSurface,
                  borderColor: modalBorder
                }
              ]}
            >
              <Pressable
                style={[styles.actionLineButton, { borderColor: appColors.line, backgroundColor: '#FFFFFF' }]}
                onPress={() => router.push('/camera')}
              >
                <Text style={[styles.actionLineButtonText, { color: '#131313' }]}>Camara</Text>
              </Pressable>

              <Pressable style={[styles.actionLineButton, { borderColor: appColors.line, backgroundColor: '#FFFFFF' }]} onPress={handleImportGallery}>
                <Text style={[styles.actionLineButtonText, { color: '#131313' }]}>Galeria +</Text>
              </Pressable>
            </View>

            {feedback ? (
              <Text style={[styles.feedback, { color: appColors.textSecondary }]}>{feedback}</Text>
            ) : null}
          </View>
        </ImageBackground>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  introPage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl
  },
  introCenter: {
    alignItems: 'center'
  },
  introLogo: {
    ...typography.title,
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: 0.6,
    color: '#131313'
  },
  introSubtitle: {
    ...typography.section,
    marginTop: spacing.sm,
    color: '#4D525A',
    letterSpacing: 0.4
  },
  introMarketing: {
    ...typography.caption,
    marginTop: spacing.md,
    color: '#7E848D',
    textTransform: 'none',
    letterSpacing: 1.1
  },
  introCursor: {
    opacity: 0.7
  },
  stagePage: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden'
  },
  stageBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg
  },
  stageBackdropOverlay: {
    ...StyleSheet.absoluteFillObject
  },
  stageCenter: {
    width: '100%',
    alignSelf: 'center',
    gap: spacing.md
  },
  libraryModal: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: radius.lg,
    borderWidth: 0.5,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3
  },
  libraryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xs
  },
  libraryTitle: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    fontWeight: '700'
  },
  libraryAction: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700'
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm
  },
  previewCellWrap: {
    width: '31.2%',
    position: 'relative'
  },
  previewCell: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.md,
    borderWidth: 0.5,
    overflow: 'hidden'
  },
  previewImage: {
    width: '100%',
    height: '100%'
  },
  deleteBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 19,
    height: 19,
    borderRadius: radius.pill,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  deleteGlyph: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center'
  },
  deleteGlyphLine: {
    position: 'absolute',
    width: 8,
    height: 1.5,
    borderRadius: 1
  },
  actionsModal: {
    width: '100%',
    alignSelf: 'center',
    borderRadius: radius.lg,
    borderWidth: 0.5,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3
  },
  actionLineButton: {
    flex: 1,
    borderRadius: radius.pill,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm
  },
  actionLineButtonText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    textAlign: 'center'
  },
  feedback: {
    ...typography.caption,
    textAlign: 'center',
    letterSpacing: 0.5,
    textTransform: 'none'
  }
});
