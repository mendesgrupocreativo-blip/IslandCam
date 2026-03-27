import { memo, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import AdjustmentSlider from '@/components/editor/AdjustmentSlider';
import GrainTypePicker from '@/components/editor/GrainTypePicker';
import HslControls from '@/components/editor/HslControls';
import { cropTools, editorTabs } from '@/constants/editor';
import { editorAdjustmentsConfig } from '@/constants/editorAdjustments';
import { radius, spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';
import { EditorTab } from '@/types/editor';

type AdjustmentsPanelProps = {
  activeTab: EditorTab;
};

function AdjustmentsPanelBase({ activeTab }: AdjustmentsPanelProps) {
  const appColors = useAppColors();
  const resetAdjustments = useEditorStore((state) => state.resetAdjustments);
  const [showGrainAdvanced, setShowGrainAdvanced] = useState(false);
  const sliderItems = useMemo(
    () => editorAdjustmentsConfig.filter((item) => item.tab === activeTab),
    [activeTab]
  );

  const sliderByKey = useMemo(() => {
    return Object.fromEntries(sliderItems.map((item) => [item.key, item])) as Record<string, (typeof sliderItems)[number]>;
  }, [sliderItems]);

  if (activeTab === editorTabs[0]) {
    return null;
  }

  if (activeTab === 'Recortar') {
    return (
      <View style={styles.panel}>
        {cropTools.map((tool) => (
          <View key={tool} style={[styles.cropRow, { borderBottomColor: appColors.line }]}>
            <Text style={[styles.cropLabel, { color: appColors.textPrimary }]}>{tool}</Text>
            <Text style={[styles.cropValue, { color: appColors.textSecondary }]}>Proximamente</Text>
          </View>
        ))}
      </View>
    );
  }

  return (
    <View style={styles.panel}>
      <View style={styles.header}>
        <Text style={[styles.sectionTitle, { color: appColors.textSecondary }]}>Ajustes Activos</Text>
        <Pressable onPress={resetAdjustments} hitSlop={8}>
          <Text style={[styles.resetText, { color: appColors.textPrimary }]}>Reiniciar</Text>
        </Pressable>
      </View>

      {activeTab === 'Efectos' && sliderByKey.grain ? <AdjustmentSlider config={sliderByKey.grain} /> : null}

      {activeTab === 'Efectos' ? (
        <>
          <Pressable
            style={[styles.grainAdvancedToggle, { borderColor: appColors.line, backgroundColor: appColors.surface }]}
            onPress={() => setShowGrainAdvanced((prev) => !prev)}
          >
            <Text style={[styles.grainAdvancedText, { color: appColors.textPrimary }]}>
              {showGrainAdvanced ? 'Ocultar grano avanzado' : 'Personalizar grano'}
            </Text>
          </Pressable>

          {showGrainAdvanced && sliderByKey.grainSize ? <AdjustmentSlider config={sliderByKey.grainSize} /> : null}
          {showGrainAdvanced && sliderByKey.grainDensity ? <AdjustmentSlider config={sliderByKey.grainDensity} /> : null}
          {showGrainAdvanced ? <GrainTypePicker /> : null}
        </>
      ) : null}

      {activeTab === 'Efectos' && sliderByKey.vignette ? <AdjustmentSlider config={sliderByKey.vignette} /> : null}
      {activeTab === 'Efectos' && sliderByKey.haze ? <AdjustmentSlider config={sliderByKey.haze} /> : null}
      {activeTab === 'Efectos' && sliderByKey.blur ? <AdjustmentSlider config={sliderByKey.blur} /> : null}
      {activeTab === 'Efectos' && sliderByKey.focus ? <AdjustmentSlider config={sliderByKey.focus} /> : null}

      {activeTab !== 'Efectos'
        ? sliderItems.map((config) => <AdjustmentSlider key={config.key} config={config} />)
        : null}

      {activeTab === 'Color' ? <HslControls /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xl
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md
  },
  sectionTitle: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  resetText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  grainAdvancedToggle: {
    borderWidth: 0.5,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md
  },
  grainAdvancedText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  },
  cropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 0.5,
    paddingVertical: spacing.md
  },
  cropLabel: {
    ...typography.body
  },
  cropValue: {
    ...typography.caption,
    letterSpacing: 0.8
  }
});

const AdjustmentsPanel = memo(AdjustmentsPanelBase);
export default AdjustmentsPanel;
