import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import StarSlider from '@/components/common/StarSlider';
import { AdjustmentConfig } from '@/constants/editorAdjustments';
import { radius, spacing, typography } from '@/constants/theme';
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';

type AdjustmentSliderProps = {
  config: AdjustmentConfig;
};

function AdjustmentSliderBase({ config }: AdjustmentSliderProps) {
  const appColors = useAppColors();
  const storeValue = useEditorStore((state) => state.adjustments[config.key]);
  const setAdjustment = useEditorStore((state) => state.setAdjustment);
  const [localValue, setLocalValue] = useState(storeValue);

  useEffect(() => {
    setLocalValue(storeValue);
  }, [storeValue]);

  const { debounced, flush } = useDebouncedCallback(
    (value: number) => setAdjustment(config.key, value),
    70
  );

  const displayValue = useMemo(() => Math.round(localValue), [localValue]);

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Text style={[styles.label, { color: appColors.textPrimary }]}>{config.label}</Text>
        <Text style={[styles.value, { color: appColors.textSecondary }]}>{displayValue}</Text>
      </View>
      <View style={[styles.sliderShell, { backgroundColor: appColors.surface, borderColor: appColors.line }]}>
        <StarSlider
          starColor={appColors.textPrimary}
          value={localValue}
          onValueChange={(value) => {
            setLocalValue(value);
            debounced(value);
          }}
          onSlidingComplete={(value) => flush(value)}
          minimumValue={config.min}
          maximumValue={config.max}
          step={config.step}
          minimumTrackTintColor={appColors.textPrimary}
          maximumTrackTintColor={appColors.line}
          style={styles.slider}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs
  },
  label: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  },
  value: {
    ...typography.caption,
    letterSpacing: 1
  },
  sliderShell: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    paddingHorizontal: spacing.sm
  },
  slider: {
    width: '100%',
    height: 30
  }
});

const AdjustmentSlider = memo(AdjustmentSliderBase);
export default AdjustmentSlider;
