import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View, Image } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import { radius, spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { useEditorStore } from '@/store/editorStore';

const FREE_FEATURES = ['8 presets incluidos', 'Ajustes basicos', 'Guardado estandar'];
const PRO_FEATURES = ['Presets premium Caribe', 'Control avanzado de imagen', 'Resultados profesionales'];

export default function PremiumScreen() {
  const appColors = useAppColors();
  const activeImageUri = useEditorStore((state) => state.image.uri);
  const recentImages = useEditorStore((state) => state.recentImages);
  const backgroundUri = activeImageUri || recentImages[0] || null;

  return (
    <ScreenContainer fullBleed>
      <View style={[styles.screen, { backgroundColor: appColors.bg }]}>
        {backgroundUri ? <Image source={{ uri: backgroundUri }} style={styles.backgroundImage} resizeMode="cover" /> : null}
        <View style={[styles.backgroundOverlay, { backgroundColor: appColors.bg }]} />

        <View style={styles.content}>
          <View style={styles.heroTop}>
            <Text style={[styles.kicker, { color: appColors.textSecondary }]}>ISLAND CAM PRO</Text>
            <Text style={[styles.logo, { color: appColors.textPrimary }]}>Island Cam</Text>
            <Text style={[styles.headline, { color: appColors.textPrimary }]}>El color del Caribe en tu camara</Text>
          </View>

          <View
            style={[
              styles.planModule,
              { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight }
            ]}
          >
            <View style={styles.planSection}>
              <Text style={[styles.planTitle, { color: appColors.textPrimary }]}>GRATIS</Text>
              {FREE_FEATURES.map((feature) => (
                <Text key={feature} style={[styles.planItem, { color: appColors.textPrimary }]}>
                  {feature}
                </Text>
              ))}
            </View>

            <View style={[styles.planDivider, { backgroundColor: appColors.glassBorder }]} />

            <View style={styles.planSection}>
              <Text style={[styles.planTitle, styles.planTitlePro, { color: appColors.textPrimary }]}>PRO</Text>
              {PRO_FEATURES.map((feature) => (
                <Text key={feature} style={[styles.planItem, styles.planItemPro, { color: appColors.textPrimary }]}>
                  {feature}
                </Text>
              ))}
            </View>
          </View>

          <View
            style={[
              styles.actionsWrap,
              { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight }
            ]}
          >
            <Pressable style={[styles.actionButton, { backgroundColor: appColors.textPrimary }]} onPress={() => router.push('/editor')}>
              <Text style={[styles.actionPrimaryText, { color: appColors.bg }]}>Desbloquear Pro</Text>
            </Pressable>

            <Pressable
              style={[
                styles.actionButton,
                styles.secondaryButton,
                { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight }
              ]}
              onPress={() => router.push('/editor')}
            >
              <Text style={[styles.actionSecondaryText, { color: appColors.textPrimary }]}>Seguir gratis</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.2
  },
  content: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl,
    paddingBottom: spacing.xl
  },
  heroTop: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm
  },
  kicker: {
    ...typography.caption,
    textAlign: 'center',
    letterSpacing: 1.6,
    textTransform: 'uppercase'
  },
  logo: {
    ...typography.title,
    textAlign: 'center',
    fontSize: 58,
    lineHeight: 64,
    letterSpacing: 0.25
  },
  headline: {
    ...typography.section,
    textAlign: 'center',
    fontWeight: '400',
    fontSize: 18,
    lineHeight: 24
  },
  planModule: {
    borderRadius: radius.lg,
    borderWidth: 0.5,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.md
  },
  planSection: {
    width: '100%',
    alignItems: 'center',
    gap: spacing.xs
  },
  planDivider: {
    width: '100%',
    height: 0.6
  },
  planTitle: {
    ...typography.caption,
    textAlign: 'center',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    fontWeight: '700',
    fontSize: 14,
    lineHeight: 18
  },
  planTitlePro: {
    fontSize: 15,
    letterSpacing: 1.6
  },
  planItem: {
    ...typography.caption,
    textAlign: 'center',
    textTransform: 'none',
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '500'
  },
  planItemPro: {
    fontWeight: '600'
  },
  actionsWrap: {
    borderRadius: radius.lg,
    borderWidth: 0.5,
    padding: spacing.sm,
    flexDirection: 'row',
    gap: spacing.sm,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3
  },
  actionButton: {
    flex: 1,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md
  },
  secondaryButton: {
    borderWidth: 0.5
  },
  actionPrimaryText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  },
  actionSecondaryText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.1
  }
});
