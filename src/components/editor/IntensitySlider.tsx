import { StyleSheet, Text, View } from 'react-native';

import StarSlider from '@/components/common/StarSlider';
import { spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';

type IntensitySliderProps = {
  value: number;
  onChange: (value: number) => void;
};

export default function IntensitySlider({ value, onChange }: IntensitySliderProps) {
  const appColors = useAppColors();

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <Text style={[styles.label, { color: appColors.textSecondary }]}>Intensidad del preset</Text>
        <Text style={[styles.value, { color: appColors.textPrimary }]}>{Math.round(value)}</Text>
      </View>
      <StarSlider
        starColor={appColors.textPrimary}
        value={value}
        onValueChange={onChange}
        minimumValue={0}
        maximumValue={100}
        step={1}
        minimumTrackTintColor={appColors.textPrimary}
        maximumTrackTintColor={appColors.line}
        style={styles.slider}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: spacing.sm,
    marginBottom: spacing.md
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.xs
  },
  label: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase'
  },
  value: {
    ...typography.caption,
    letterSpacing: 1.2
  },
  slider: {
    width: '100%',
    height: 20
  }
});
