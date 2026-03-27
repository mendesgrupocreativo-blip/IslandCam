import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import StarSlider from '@/components/common/StarSlider';
import { hslGroups } from '@/constants/editorAdjustments';
import { radius, spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';
import { HslChannel } from '@/types/editor';

const channels: Array<{ key: HslChannel; label: string }> = [
  { key: 'hue', label: 'Hue' },
  { key: 'saturation', label: 'Saturation' },
  { key: 'luminance', label: 'Luminance' }
];

function HslControlsBase() {
  const appColors = useAppColors();
  const activeGroup = useEditorStore((state) => state.activeHslGroup);
  const groupValues = useEditorStore((state) => state.hslAdjustments[state.activeHslGroup]);
  const setActiveGroup = useEditorStore((state) => state.setActiveHslGroup);
  const setHslAdjustment = useEditorStore((state) => state.setHslAdjustment);

  return (
    <View style={[styles.panel, { borderColor: appColors.line, backgroundColor: appColors.surface }]}> 
      <Text style={[styles.title, { color: appColors.textPrimary }]}>HSL Por Color</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.groupRow}>
        {hslGroups.map((group) => {
          const isActive = group.key === activeGroup;
          return (
            <Pressable
              key={group.key}
              onPress={() => setActiveGroup(group.key)}
              style={[
                styles.groupChip,
                {
                  borderColor: isActive ? appColors.textPrimary : appColors.line,
                  backgroundColor: isActive ? appColors.muted : appColors.surface
                }
              ]}
            >
              <Text style={[styles.groupChipLabel, { color: isActive ? appColors.textPrimary : appColors.textSecondary }]}>
                {group.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {channels.map((channel) => {
        const value = Math.round(groupValues[channel.key]);
        return (
          <View key={channel.key} style={styles.sliderWrap}>
            <View style={styles.sliderHeader}>
              <Text style={[styles.sliderLabel, { color: appColors.textPrimary }]}>{channel.label}</Text>
              <Text style={[styles.sliderValue, { color: appColors.textSecondary }]}>{value}</Text>
            </View>
            <View style={[styles.sliderShell, { borderColor: appColors.line, backgroundColor: appColors.surface }]}> 
              <StarSlider
                starColor={appColors.textPrimary}
                value={groupValues[channel.key]}
                minimumValue={-100}
                maximumValue={100}
                step={1}
                minimumTrackTintColor={appColors.textPrimary}
                maximumTrackTintColor={appColors.line}
                onValueChange={(next) => setHslAdjustment(activeGroup, channel.key, next)}
              />
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderWidth: 0.5,
    borderRadius: radius.lg,
    padding: spacing.md,
    marginTop: spacing.sm
  },
  title: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: spacing.sm
  },
  groupRow: {
    gap: spacing.sm,
    marginBottom: spacing.md
  },
  groupChip: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs
  },
  groupChipLabel: {
    ...typography.caption,
    letterSpacing: 0.8,
    textTransform: 'uppercase'
  },
  sliderWrap: {
    marginBottom: spacing.sm
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs
  },
  sliderLabel: {
    ...typography.caption,
    letterSpacing: 1
  },
  sliderValue: {
    ...typography.caption,
    letterSpacing: 1
  },
  sliderShell: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    paddingHorizontal: spacing.sm
  }
});

const HslControls = memo(HslControlsBase);
export default HslControls;
