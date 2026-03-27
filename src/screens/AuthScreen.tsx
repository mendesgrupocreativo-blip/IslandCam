import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import ScreenContainer from '@/components/common/ScreenContainer';
import { colors, radius, spacing, typography } from '@/constants/theme';

export default function AuthScreen() {
  return (
    <ScreenContainer>
      <View style={styles.content}>
        <Text style={styles.title}>Auth</Text>
        <Text style={styles.subtitle}>Pantalla base para login y registro (fase 9).</Text>
      </View>

      <Pressable style={styles.button} onPress={() => router.replace('/')}>
        <Text style={styles.buttonText}>Ir al home</Text>
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    marginTop: spacing.xxxl,
    marginBottom: spacing.xxl,
    gap: spacing.md
  },
  title: {
    ...typography.title,
    color: colors.textPrimary
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary
  },
  button: {
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: spacing.md,
    alignItems: 'center'
  },
  buttonText: {
    ...typography.caption,
    color: colors.textPrimary,
    textTransform: 'uppercase'
  }
});
