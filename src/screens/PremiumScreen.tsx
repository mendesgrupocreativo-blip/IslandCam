import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import { colors, radius, spacing, typography } from '@/constants/theme';

const PRO_FEATURES = [
  'Presets exclusivos con look editorial avanzado',
  'Mayor rango de intensidad y ajustes mas finos',
  'Exportacion limpia para feed y campañas',
  'Nuevos packs visuales inspirados en isla'
];

const FREE_FEATURES = ['8 presets base', 'Ajustes esenciales', 'Exportacion estandar'];

export default function PremiumScreen() {
  return (
    <ScreenContainer>
      <View style={styles.page}>
        <View style={styles.headerBlock}>
          <Text style={styles.kicker}>Island Cam Pro</Text>
          <Text style={styles.title}>Haz que cada foto se vea publicada.</Text>
          <Text style={styles.subtitle}>
            Lleva tu edicion a un nivel mas editorial con presets premium y control visual superior.
          </Text>
        </View>

        <View style={styles.compareGrid}>
          <View style={styles.column}>
            <Text style={styles.columnTitle}>Gratis</Text>
            {FREE_FEATURES.map((feature) => (
              <Text key={feature} style={styles.columnItem}>
                {feature}
              </Text>
            ))}
          </View>

          <View style={[styles.column, styles.proColumn]}>
            <Text style={styles.columnTitle}>Pro</Text>
            {PRO_FEATURES.map((feature) => (
              <Text key={feature} style={styles.columnItem}>
                {feature}
              </Text>
            ))}
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable style={styles.primaryButton} onPress={() => router.push('/editor')}>
            <Text style={styles.primaryButtonText}>Desbloquear Pro</Text>
          </Pressable>

          <Pressable style={styles.secondaryButton} onPress={() => router.push('/editor')}>
            <Text style={styles.secondaryButtonText}>Seguir con version gratis</Text>
          </Pressable>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: spacing.lg
  },
  headerBlock: {
    gap: spacing.md
  },
  kicker: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.4
  },
  title: {
    ...typography.title,
    color: colors.textPrimary,
    fontSize: 38,
    lineHeight: 42
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    maxWidth: 340,
    lineHeight: 23
  },
  compareGrid: {
    gap: spacing.md
  },
  column: {
    borderRadius: radius.lg,
    borderWidth: 0.5,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    gap: spacing.sm
  },
  proColumn: {
    borderColor: colors.textPrimary
  },
  columnTitle: {
    ...typography.caption,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  columnItem: {
    ...typography.body,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20
  },
  actions: {
    gap: spacing.md
  },
  primaryButton: {
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md
  },
  primaryButtonText: {
    ...typography.caption,
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 1.3
  },
  secondaryButton: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md
  },
  secondaryButtonText: {
    ...typography.caption,
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  }
});
