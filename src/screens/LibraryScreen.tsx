import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import ProcessedPhoto from '@/components/editor/ProcessedPhoto';
import { radius, spacing, typography } from '@/constants/theme';
import { presets } from '@/data/presets';
import { useAppColors } from '@/hooks/useAppColors';
import {
  deleteIslandCamLibraryUri,
  downloadEditedImageOnWeb,
  downloadImageUriOnWeb,
  ingestUrisToIslandCamLibrary,
  loadIslandCamGalleryUris,
  saveImageToGallery
} from '@/services/exportService';
import { pickImageFromGallery } from '@/services/imagePickerService';
import { useEditorStore } from '@/store/editorStore';
import { getPresetLutId } from '@/services/lutService';

const normalizeUriKey = (uri: string) => {
  const safe = (uri || '').trim();
  if (!safe) {
    return '';
  }

  const withoutFragment = safe.split('#')[0] ?? safe;
  const withoutQuery = withoutFragment.split('?')[0] ?? withoutFragment;
  const slashNormalized = withoutQuery.replace(/\\/g, '/');

  try {
    return decodeURIComponent(slashNormalized);
  } catch {
    return slashNormalized;
  }
};

const getUriToken = (uri: string) => {
  const normalized = normalizeUriKey(uri);
  if (!normalized) {
    return '';
  }
  const token = normalized.split('/').pop() ?? normalized;
  return token.toLowerCase();
};

function SaveImageIcon({ color }: { color: string }) {
  return (
    <View style={[styles.saveIconFrame, { borderColor: color }]}>
      <View style={[styles.saveIconDot, { backgroundColor: color }]} />
      <View style={[styles.saveIconStrokeLeft, { backgroundColor: color }]} />
      <View style={[styles.saveIconStrokeRight, { backgroundColor: color }]} />
    </View>
  );
}

export default function LibraryScreen() {
  const appColors = useAppColors();
  const recentImages = useEditorStore((state) => state.recentImages);
  const recipesByUri = useEditorStore((state) => state.recipesByUri);
  const copiedRecipe = useEditorStore((state) => state.copiedRecipe);
  const openRecentImage = useEditorStore((state) => state.openRecentImage);
  const removeRecentImage = useEditorStore((state) => state.removeRecentImage);
  const appendRecentImages = useEditorStore((state) => state.appendRecentImages);
  const copyRecipeFromUri = useEditorStore((state) => state.copyRecipeFromUri);
  const applyCopiedRecipeToUris = useEditorStore((state) => state.applyCopiedRecipeToUris);

  const [selectedUris, setSelectedUris] = useState<string[]>([]);
  const [pastedUris, setPastedUris] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [aspectRatios, setAspectRatios] = useState<Record<string, number>>({});
  const ratioCacheRef = useRef<Record<string, number>>({});
  const pastedBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
    let active = true;

    recentImages.forEach((uri) => {
      if (ratioCacheRef.current[uri]) {
        return;
      }

      Image.getSize(
        uri,
        (width, height) => {
          if (!active) {
            return;
          }

          const aspectRatio = width > 0 && height > 0 ? width / height : 1;
          ratioCacheRef.current[uri] = aspectRatio;
          setAspectRatios((current) => ({ ...current, [uri]: aspectRatio }));
        },
        () => {
          if (!active) {
            return;
          }

          ratioCacheRef.current[uri] = 1;
          setAspectRatios((current) => ({ ...current, [uri]: 1 }));
        }
      );
    });

    return () => {
      active = false;
    };
  }, [recentImages]);

  useEffect(
    () => () => {
      if (pastedBadgeTimerRef.current) {
        clearTimeout(pastedBadgeTimerRef.current);
      }
    },
    []
  );

  useEffect(() => {
    const visibleSet = new Set(recentImages);
    setSelectedUris((current) => current.filter((uri) => visibleSet.has(uri)));
    setPastedUris((current) => current.filter((uri) => visibleSet.has(uri)));
  }, [recentImages]);

  const selectedSet = useMemo(() => new Set(selectedUris), [selectedUris]);
  const recipeLookup = useMemo(() => {
    const byNormalized = new Map<string, (typeof recipesByUri)[string]>();
    const tokenBuckets = new Map<string, Array<(typeof recipesByUri)[string]>>();

    Object.entries(recipesByUri).forEach(([key, recipe]) => {
      const normalized = normalizeUriKey(key);
      if (normalized && !byNormalized.has(normalized)) {
        byNormalized.set(normalized, recipe);
      }

      const token = getUriToken(key);
      if (!token) {
        return;
      }

      const current = tokenBuckets.get(token) ?? [];
      current.push(recipe);
      tokenBuckets.set(token, current);
    });

    return { byNormalized, tokenBuckets };
  }, [recipesByUri]);
  const masonryColumns = useMemo(() => {
    const columns: [string[], string[], string[]] = [[], [], []];
    const columnHeights = [0, 0, 0];

    recentImages.forEach((uri) => {
      const ratio = aspectRatios[uri] ?? 1;
      const normalizedHeight = 1 / Math.max(ratio, 0.2);
      let targetIndex = 0;

      if (columnHeights[1] < columnHeights[targetIndex]) {
        targetIndex = 1;
      }

      if (columnHeights[2] < columnHeights[targetIndex]) {
        targetIndex = 2;
      }

      columns[targetIndex].push(uri);
      columnHeights[targetIndex] += normalizedHeight;
    });

    return columns;
  }, [aspectRatios, recentImages]);
  const selectionCount = selectedUris.length;
  const hasSelection = selectionCount > 0;
  const canEdit = selectionCount === 1;
  const canCopy = selectionCount === 1;
  const canPaste = hasSelection;

  const toggleSelection = (uri: string) => {
    setSelectedUris((current) =>
      current.includes(uri) ? current.filter((item) => item !== uri) : [...current, uri]
    );
  };

  const openForEdit = (uri: string) => {
    openRecentImage(uri);
    router.push('/editor');
  };

  const handleTilePress = (uri: string) => {
    setFeedback(null);
    toggleSelection(uri);
  };

  const handleTileLongPress = (uri: string) => {
    setFeedback(null);
    toggleSelection(uri);
  };

  const handleEditSelection = () => {
    if (!canEdit || isProcessing) {
      return;
    }

    const target = selectedUris[0];
    setSelectedUris([]);
    openForEdit(target);
  };

  const handleCopy = () => {
    if (!canCopy || isProcessing) {
      return;
    }

    const targetUri = selectedUris[0];
    const copied = copyRecipeFromUri(targetUri);

    if (!copied) {
      setFeedback('Esta foto aun no tiene ajustes guardados.');
      return;
    }

    setSelectedUris([]);
    setFeedback('Ajustes copiados. Selecciona foto(s) destino y toca Pegar.');
  };

  const handlePaste = () => {
    if (!canPaste || isProcessing) {
      return;
    }

    if (!copiedRecipe) {
      setFeedback('Primero copia ajustes desde una foto.');
      return;
    }

    applyCopiedRecipeToUris(selectedUris);
    setPastedUris(selectedUris);
    if (pastedBadgeTimerRef.current) {
      clearTimeout(pastedBadgeTimerRef.current);
    }
    pastedBadgeTimerRef.current = setTimeout(() => {
      setPastedUris((current) =>
        current.filter((uri) => !selectedUris.includes(uri))
      );
    }, 2200);
    setFeedback(
      selectedUris.length === 1
        ? 'Ajustes pegados en 1 foto.'
        : `Ajustes pegados en ${selectedUris.length} fotos.`
    );
  };

  const handleImportMore = async () => {
    if (isProcessing) {
      return;
    }

    setIsProcessing(true);
    setFeedback(null);

    const result = await pickImageFromGallery();

    if (result.status === 'error') {
      setFeedback(result.message);
      setIsProcessing(false);
      return;
    }

    if (result.status === 'cancelled') {
      setIsProcessing(false);
      return;
    }

    const persistedUris = await ingestUrisToIslandCamLibrary(result.uris);
    appendRecentImages(persistedUris.length ? persistedUris : result.uris);
    setFeedback(
      result.uris.length === 1
        ? '1 foto agregada a tu biblioteca.'
        : `${result.uris.length} fotos agregadas a tu biblioteca.`
    );
    setSelectedUris([]);
    setIsProcessing(false);
  };

  const handleSaveSelection = async () => {
    if (!hasSelection || isProcessing) {
      return;
    }

    setIsProcessing(true);
    setFeedback(null);

    let success = 0;
    let failed = 0;

    const resolveRecipeForUri = (uri: string) => {
      const normalized = normalizeUriKey(uri);
      const token = getUriToken(uri);
      const tokenBucket = token ? recipeLookup.tokenBuckets.get(token) ?? [] : [];

      return (
        recipesByUri[uri] ??
        (normalized ? recipeLookup.byNormalized.get(normalized) ?? null : null) ??
        (tokenBucket.length === 1 ? tokenBucket[0] : null)
      );
    };

    for (let index = 0; index < selectedUris.length; index += 1) {
      const uri = selectedUris[index];
      const recipe = resolveRecipeForUri(uri);

      if (Platform.OS === 'web') {
        const filename = `island-cam-biblioteca-${Date.now()}-${index + 1}.jpg`;
        const result =
          recipe !== null
            ? await downloadEditedImageOnWeb({
                uri,
                filename,
                adjustments: recipe.adjustments,
                hslAdjustments: recipe.hslAdjustments,
                grainType: recipe.grainType,
                selectedPresetId: recipe.selectedPresetId,
                presetIntensity: recipe.presetIntensity
              })
            : await downloadImageUriOnWeb(uri, filename);

        if (result.status === 'success') {
          success += 1;
        } else {
          failed += 1;
        }
      } else {
        const result = await saveImageToGallery(uri);
        if (result.status === 'success') {
          success += 1;
        } else {
          failed += 1;
        }
      }
    }

    setIsProcessing(false);

    if (failed === 0) {
      setFeedback(success === 1 ? '1 foto guardada.' : `${success} fotos guardadas.`);
      return;
    }

    setFeedback(`Guardadas ${success}. Fallaron ${failed}.`);
  };

  const handleDeleteSelection = async () => {
    if (!hasSelection || isProcessing) {
      return;
    }

    setIsProcessing(true);
    setFeedback(null);

    let removed = 0;

    for (const uri of selectedUris) {
      await deleteIslandCamLibraryUri(uri);
      removeRecentImage(uri);
      removed += 1;
    }

    setIsProcessing(false);
    setSelectedUris([]);
    setFeedback(removed === 1 ? '1 foto eliminada.' : `${removed} fotos eliminadas.`);
  };

  const renderTile = (item: string) => {
    const selected = selectedSet.has(item);
    const justPasted = pastedUris.includes(item);
    const aspectRatio = aspectRatios[item] ?? 1;
    const normalized = normalizeUriKey(item);
    const token = getUriToken(item);
    const tokenBucket = token ? recipeLookup.tokenBuckets.get(token) ?? [] : [];
    const recipe =
      recipesByUri[item] ??
      (normalized ? recipeLookup.byNormalized.get(normalized) ?? null : null) ??
      (tokenBucket.length === 1 ? tokenBucket[0] : null);
    const selectedTone = presets.find((preset) => preset.id === recipe?.selectedPresetId)?.previewTone ?? '#E8E5DF';

    return (
      <View key={item} style={styles.cellWrap}>
        <View style={styles.cellSpacing}>
          <Pressable
            style={[
              styles.cell,
              { borderColor: appColors.line, backgroundColor: appColors.surface, aspectRatio },
              selected && { borderColor: appColors.textPrimary, borderWidth: 1.2 }
            ]}
            onPress={() => handleTilePress(item)}
            onLongPress={() => handleTileLongPress(item)}
          >
            {recipe ? (
              <ProcessedPhoto
                imageUri={item}
                tone={selectedTone}
                aspectRatio={aspectRatio}
                borderRadius={radius.md}
                contentFit="cover"
                adjustments={recipe.adjustments}
                hslAdjustments={recipe.hslAdjustments}
                grainType={recipe.grainType}
                selectedPresetId={recipe.selectedPresetId}
                selectedLutId={recipe.selectedLutId ?? getPresetLutId(recipe.selectedPresetId ?? null)}
                presetIntensity={recipe.presetIntensity}
              />
            ) : (
              <Image
                source={{ uri: item }}
                style={styles.thumb}
                resizeMode="cover"
                onError={() => {}}
              />
            )}
            {selected ? (
              <View style={[styles.selectedBadge, { backgroundColor: appColors.glassDark, borderColor: appColors.glassBorder }]}>
                <Text style={[styles.selectedBadgeText, { color: appColors.glassTextOnDark }]}>✓</Text>
              </View>
            ) : null}
            {justPasted ? (
              <View style={[styles.pastedBadge, { backgroundColor: appColors.glassDark, borderColor: appColors.glassBorder }]}>
                <Text style={[styles.pastedBadgeText, { color: appColors.glassTextOnDark }]}>PEGADO</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <ScreenContainer>
      <View style={styles.header}>
        <Pressable onPress={() => router.push('/')}>
          <Text style={[styles.back, { color: appColors.textSecondary }]}>Atras</Text>
        </Pressable>
        <Text style={[styles.title, { color: appColors.textPrimary }]}>Island Cam</Text>
        <Pressable
          style={[styles.addButton, isProcessing && styles.disabled]}
          onPress={handleImportMore}
          disabled={isProcessing}
        >
          <Text style={[styles.addButtonText, { color: appColors.textPrimary }]}>+</Text>
        </Pressable>
      </View>

      {feedback ? <Text style={[styles.feedback, { color: appColors.textSecondary }]}>{feedback}</Text> : null}

      {recentImages.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={[styles.emptyTitle, { color: appColors.textPrimary }]}>No hay fotos en biblioteca</Text>
          <Text style={[styles.emptyBody, { color: appColors.textSecondary }]}>
            Toca + para agregar fotos desde tu galeria o exporta desde el editor.
          </Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.gridContent}
        >
          <View style={styles.gridRow}>
            {masonryColumns.map((column, columnIndex) => (
              <View key={`column-${columnIndex}`} style={styles.gridColumn}>
                {column.map((uri) => renderTile(uri))}
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      <View
        style={[
          styles.bottomBar,
          {
            borderColor: appColors.glassBorder,
            backgroundColor: appColors.glassLight
          }
        ]}
      >
        <Pressable
          style={styles.menuButton}
          onPress={handleEditSelection}
          disabled={!canEdit || isProcessing}
        >
          <Text style={[styles.menuText, { color: appColors.textPrimary }]}>Editar</Text>
        </Pressable>

        <Pressable
          style={styles.menuButton}
          onPress={handleCopy}
          disabled={!canCopy || isProcessing}
        >
          <Text style={[styles.menuText, { color: appColors.textPrimary }]}>Copiar</Text>
        </Pressable>

        <Pressable
          style={styles.menuButton}
          onPress={handlePaste}
          disabled={!canPaste || isProcessing}
        >
          <Text style={[styles.menuText, { color: appColors.textPrimary }]}>Pegar</Text>
        </Pressable>

        <Pressable
          style={styles.menuButton}
          onPress={handleSaveSelection}
          disabled={!hasSelection || isProcessing}
          accessibilityLabel="Guardar"
        >
          <SaveImageIcon color={appColors.textPrimary} />
        </Pressable>

        <Pressable
          style={styles.menuButton}
          onPress={handleDeleteSelection}
          disabled={!hasSelection || isProcessing}
        >
          <Text style={[styles.menuText, { color: appColors.textPrimary }]}>Eliminar</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm
  },
  back: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  title: {
    ...typography.section,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: 0.3
  },
  addButton: {
    minWidth: 24,
    alignItems: 'center'
  },
  addButtonText: {
    ...typography.section,
    textTransform: 'none',
    lineHeight: 28,
    fontSize: 30,
    includeFontPadding: false
  },
  feedback: {
    ...typography.caption,
    textTransform: 'none',
    letterSpacing: 0.4,
    textAlign: 'center',
    marginBottom: spacing.sm
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xl
  },
  emptyTitle: {
    ...typography.section,
    textAlign: 'center'
  },
  emptyBody: {
    ...typography.body,
    textAlign: 'center'
  },
  gridContent: {
    paddingBottom: 120
  },
  gridRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start'
  },
  gridColumn: {
    width: '31.7%'
  },
  cellWrap: {
    width: '100%'
  },
  cellSpacing: {
    marginBottom: spacing.sm
  },
  cell: {
    width: '100%',
    borderRadius: radius.md,
    borderWidth: 0.5,
    overflow: 'hidden'
  },
  thumb: {
    width: '100%',
    height: '100%'
  },
  selectedBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 20,
    height: 20,
    borderRadius: radius.pill,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center'
  },
  selectedBadgeText: {
    ...typography.caption,
    textTransform: 'none',
    includeFontPadding: false,
    lineHeight: 12,
    fontSize: 12
  },
  pastedBadge: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    borderRadius: radius.pill,
    borderWidth: 0.5,
    paddingHorizontal: 6,
    paddingVertical: 2
  },
  pastedBadgeText: {
    ...typography.caption,
    textTransform: 'uppercase',
    includeFontPadding: false,
    lineHeight: 12,
    fontSize: 10,
    letterSpacing: 0.8
  },
  bottomBar: {
    position: 'absolute',
    left: spacing.xxl,
    right: spacing.xxl,
    bottom: spacing.xl,
    borderRadius: radius.pill,
    borderWidth: 0.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.lg,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 3
  },
  menuButton: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2
  },
  disabled: {
    opacity: 0.4
  },
  menuText: {
    ...typography.caption,
    fontWeight: '500',
    fontSize: 11,
    lineHeight: 13,
    textTransform: 'none',
    letterSpacing: 0.35,
    textAlign: 'center'
  },
  saveIconFrame: {
    width: 16,
    height: 12,
    borderWidth: 1.2,
    borderRadius: 2.5,
    position: 'relative'
  },
  saveIconDot: {
    position: 'absolute',
    width: 2.3,
    height: 2.3,
    borderRadius: 1.15,
    top: 2.2,
    right: 2.2
  },
  saveIconStrokeLeft: {
    position: 'absolute',
    left: 2.2,
    bottom: 2.8,
    width: 5.2,
    height: 1.3,
    transform: [{ rotate: '-24deg' }]
  },
  saveIconStrokeRight: {
    position: 'absolute',
    left: 6.1,
    bottom: 3.5,
    width: 6.2,
    height: 1.3,
    transform: [{ rotate: '18deg' }]
  },
});
