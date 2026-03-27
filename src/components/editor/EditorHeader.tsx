import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';

type EditorHeaderProps = {
  title: string;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onBackPress?: () => void;
};

export default function EditorHeader({ title, isDarkMode, onToggleTheme, onBackPress }: EditorHeaderProps) {
  const appColors = useAppColors();
  const handleBack = () => {
    if (onBackPress) {
      onBackPress();
      return;
    }

    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace('/');
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={handleBack} style={styles.actionButton}>
        <Text style={[styles.actionText, { color: appColors.textSecondary }]}>Atras</Text>
      </Pressable>

      <View style={styles.centerGroup}>
        <Text style={[styles.title, { color: appColors.textPrimary }]}>{title}</Text>
        <Pressable
          onPress={onToggleTheme}
          style={[styles.themeToggle, { borderColor: appColors.line, backgroundColor: appColors.surface }]}
        >
          <Text style={[styles.themeToggleText, { color: appColors.textPrimary }]}>{isDarkMode ? '☾' : '☼'}</Text>
        </Pressable>
      </View>

      <Pressable onPress={() => router.push('/export')} style={styles.actionButton}>
        <Text style={[styles.actionText, { color: appColors.textSecondary }]}>Exportar</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md
  },
  centerGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm
  },
  title: {
    ...typography.section,
    letterSpacing: 0.4,
    textAlign: 'center'
  },
  themeToggle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 0
  },
  themeToggleText: {
    ...typography.caption,
    fontSize: 14,
    lineHeight: 14,
    textAlign: 'center',
    textAlignVertical: 'center',
    includeFontPadding: false,
    letterSpacing: 0,
    textTransform: 'none'
  },
  actionButton: {
    minWidth: 72,
    paddingVertical: spacing.xs,
    alignItems: 'center'
  },
  actionText: {
    ...typography.caption,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    textAlign: 'center'
  }
});
