import { ReactNode, memo, useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import EditorTabs from '@/components/editor/EditorTabs';
import IntensitySlider from '@/components/editor/IntensitySlider';
import PresetCarousel from '@/components/editor/PresetCarousel';
import { spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { EditorTab, Preset } from '@/types/editor';

const PRESET_PANEL_HEIGHT = 248;
const ADJUSTMENTS_PANEL_HEIGHT = 286;
const TABS_BLOCK_HEIGHT = 32;
const CAROUSEL_BLOCK_HEIGHT = 132;
const SLIDER_BLOCK_HEIGHT = 52;

type EditorBottomPanelProps = {
  activeTab: EditorTab;
  onChangeTab: (tab: EditorTab) => void;
  presets: Preset[];
  selectedPresetId: string | null;
  onSelectPreset: (id: string) => void;
  imageUri: string | null;
  presetIntensity: number;
  onChangePresetIntensity: (value: number) => void;
  onPressUpgrade: () => void;
  onPressSave: () => void;
  children: ReactNode;
};

function EditorBottomPanelBase({
  activeTab,
  onChangeTab,
  presets,
  selectedPresetId,
  onSelectPreset,
  imageUri,
  presetIntensity,
  onChangePresetIntensity,
  onPressUpgrade,
  onPressSave,
  children
}: EditorBottomPanelProps) {
  const appColors = useAppColors();
  const insets = useSafeAreaInsets();
  const isPresetTab = activeTab === 'Presets';
  const safeBottom = Math.max(insets.bottom, spacing.xs);
  const panelHeight = useMemo(() => (isPresetTab ? PRESET_PANEL_HEIGHT : ADJUSTMENTS_PANEL_HEIGHT), [isPresetTab]);

  return (
    <View
      style={[
        styles.panel,
        {
          borderTopColor: appColors.line,
          backgroundColor: appColors.bg,
          height: panelHeight + safeBottom,
          paddingBottom: safeBottom
        }
      ]}
    >
      {isPresetTab ? (
        <View style={styles.presetsLayout}>
          <View style={styles.tabsBlock}>
            <EditorTabs activeTab={activeTab} onChangeTab={onChangeTab} />
          </View>

          <View style={styles.carouselBlock}>
            <PresetCarousel
              presets={presets}
              selectedPresetId={selectedPresetId}
              onSelectPreset={onSelectPreset}
              imageUri={imageUri}
            />
          </View>

          <View style={styles.sliderBlock}>
            <IntensitySlider value={presetIntensity} onChange={onChangePresetIntensity} />
          </View>
        </View>
      ) : (
        <View style={styles.adjustmentsLayout}>
          <View style={styles.tabsBlock}>
            <EditorTabs activeTab={activeTab} onChangeTab={onChangeTab} />
          </View>

          <ScrollView
            style={styles.adjustmentsScroll}
            contentContainerStyle={styles.adjustmentsContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {children}
          </ScrollView>
        </View>
      )}

      <View style={[styles.actionsRow, { borderTopColor: appColors.line }]}>
        <Pressable style={styles.actionButton} onPress={onPressUpgrade}>
          <Text style={[styles.actionText, { color: appColors.textSecondary }]}>Subir a Pro</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={onPressSave}>
          <Text style={[styles.actionText, { color: appColors.textSecondary }]}>Guardar</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderTopWidth: 0.5,
    paddingTop: spacing.xs,
    justifyContent: 'space-between'
  },
  presetsLayout: {
    flex: 1,
    minHeight: 0
  },
  adjustmentsLayout: {
    flex: 1,
    minHeight: 0
  },
  tabsBlock: {
    height: TABS_BLOCK_HEIGHT,
    justifyContent: 'center'
  },
  carouselBlock: {
    height: CAROUSEL_BLOCK_HEIGHT,
    justifyContent: 'center',
    marginTop: spacing.xs
  },
  sliderBlock: {
    height: SLIDER_BLOCK_HEIGHT,
    justifyContent: 'center',
    marginTop: spacing.sm
  },
  adjustmentsScroll: {
    flex: 1,
    minHeight: 0,
    marginTop: spacing.xs
  },
  adjustmentsContent: {
    paddingBottom: spacing.xs
  },
  actionsRow: {
    borderTopWidth: 0.5,
    paddingTop: spacing.xs,
    marginTop: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between'
  },
  actionButton: {
    paddingVertical: 1,
    paddingHorizontal: 0
  },
  actionText: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  }
});

const EditorBottomPanel = memo(EditorBottomPanelBase);
export default EditorBottomPanel;
