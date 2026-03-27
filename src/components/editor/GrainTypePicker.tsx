import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';
import { GrainType } from '@/types/editor';

const grainTypeOptions: Array<{ key: GrainType; label: string }> = [
  { key: 'fine', label: 'Fino' },
  { key: 'classic', label: 'Clasico' },
  { key: 'rough', label: 'Rugoso' }
];

function GrainTypePickerBase() {
  const appColors = useAppColors();
  const grainType = useEditorStore((state) => state.grainType);
  const setGrainType = useEditorStore((state) => state.setGrainType);

  return (
    <View style={styles.wrap}>
      <Text style={[styles.title, { color: appColors.textPrimary }]}>Tipo de grano</Text>
      <View style={styles.row}>
        {grainTypeOptions.map((option) => {
          const active = grainType === option.key;
          return (
            <Pressable
              key={option.key}
              onPress={() => setGrainType(option.key)}
              style={[
                styles.option,
                {
                  borderColor: active ? appColors.textPrimary : appColors.line,
                  backgroundColor: active ? appColors.muted : appColors.surface
                }
              ]}
            >
              <Text style={[styles.optionText, { color: active ? appColors.textPrimary : appColors.textSecondary }]}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginBottom: spacing.md
  },
  title: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginBottom: spacing.xs
  },
  row: {
    flexDirection: 'row',
    gap: spacing.sm
  },
  option: {
    flex: 1,
    minHeight: 36,
    borderRadius: radius.md,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm
  },
  optionText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 0.8
  }
});

const GrainTypePicker = memo(GrainTypePickerBase);
export default GrainTypePicker;

