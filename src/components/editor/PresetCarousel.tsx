import { memo, useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import ProcessedPhoto from '@/components/editor/ProcessedPhoto';
import { radius, spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { DEFAULT_EDITOR_ADJUSTMENTS, DEFAULT_HSL_ADJUSTMENTS, Preset } from '@/types/editor';

type PresetCarouselProps = {
  presets: Preset[];
  selectedPresetId: string | null;
  onSelectPreset: (id: string) => void;
  imageUri: string | null;
};

const PREVIEW_ASPECT_RATIO = 0.72;
const PREVIEW_INTENSITY = 100;
const CARD_WIDTH = 92;
const ITEM_HEIGHT = 128;

function PresetCarouselBase({ presets, selectedPresetId, onSelectPreset, imageUri }: PresetCarouselProps) {
  const appColors = useAppColors();
  const listData = useMemo(() => presets, [presets]);

  return (
    <FlatList
      style={styles.list}
      horizontal
      showsHorizontalScrollIndicator={false}
      data={listData}
      keyExtractor={(item) => item.id}
      ItemSeparatorComponent={() => <View style={styles.spacer} />}
      contentContainerStyle={styles.container}
      initialNumToRender={4}
      maxToRenderPerBatch={4}
      windowSize={5}
      decelerationRate="fast"
      renderItem={({ item }) => {
        const selected = item.id === selectedPresetId;

        return (
          <Pressable onPress={() => onSelectPreset(item.id)} style={styles.card}>
            <View
              style={[
                styles.previewFrame,
                {
                  borderColor: selected ? appColors.textPrimary : appColors.line,
                  borderWidth: selected ? 1.2 : 0.8,
                  backgroundColor: appColors.surface
                }
              ]}
            >
              <ProcessedPhoto
                imageUri={imageUri}
                tone={item.previewTone}
                aspectRatio={PREVIEW_ASPECT_RATIO}
                borderRadius={0}
                contentFit="cover"
                adjustments={DEFAULT_EDITOR_ADJUSTMENTS}
                hslAdjustments={DEFAULT_HSL_ADJUSTMENTS}
                selectedPresetId={item.id}
                selectedLutId={item.lutId}
                presetIntensity={PREVIEW_INTENSITY}
                placeholderText="Importa foto"
              />

              <View style={styles.labelOverlay} pointerEvents="none">
                <View style={styles.labelOverlayContent}>
                  <Text style={styles.name} numberOfLines={2} ellipsizeMode="tail">
                    {item.name}
                  </Text>
                </View>
              </View>

              {item.isPremium ? (
                <View style={styles.premiumBadge}>
                  <Text style={styles.premiumBadgeText}>PRO</Text>
                </View>
              ) : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flexGrow: 0,
    height: ITEM_HEIGHT
  },
  container: {
    alignItems: 'center',
    paddingVertical: 2,
    paddingHorizontal: spacing.sm
  },
  spacer: {
    width: spacing.sm
  },
  card: {
    width: CARD_WIDTH,
    height: ITEM_HEIGHT,
    alignItems: 'center'
  },
  previewFrame: {
    flex: 1,
    width: '100%',
    borderRadius: radius.lg,
    overflow: 'hidden'
  },
  labelOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end'
  },
  labelOverlayContent: {
    minHeight: 30,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  name: {
    ...typography.caption,
    color: '#F6F5F2',
    textTransform: 'uppercase',
    letterSpacing: 0.75,
    textAlign: 'center',
    lineHeight: 12,
    width: '100%'
  },
  premiumBadge: {
    position: 'absolute',
    top: 6,
    left: '50%',
    marginLeft: -16,
    borderRadius: radius.pill,
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 1,
    backgroundColor: 'rgba(0,0,0,0.58)'
  },
  premiumBadgeText: {
    ...typography.caption,
    color: '#F6F5F2',
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    fontSize: 8,
    lineHeight: 9,
    textAlign: 'center'
  }
});

const PresetCarousel = memo(PresetCarouselBase);
export default PresetCarousel;
