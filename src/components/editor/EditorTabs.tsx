import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';

import { editorTabs } from '@/constants/editor';
import { spacing, typography } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';
import { EditorTab } from '@/types/editor';

type EditorTabsProps = {
  activeTab: EditorTab;
  onChangeTab: (tab: EditorTab) => void;
};

export default function EditorTabs({ activeTab, onChangeTab }: EditorTabsProps) {
  const appColors = useAppColors();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {editorTabs.map((tab) => {
        const active = tab === activeTab;

        return (
          <Pressable key={tab} onPress={() => onChangeTab(tab)} style={styles.tab}>
            <Text style={[styles.label, { color: active ? appColors.textPrimary : appColors.textSecondary }]}>{tab}</Text>
            <View style={[styles.underline, { backgroundColor: active ? appColors.textPrimary : 'transparent' }]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    gap: spacing.md,
    marginBottom: spacing.xs
  },
  tab: {
    paddingVertical: spacing.xs
  },
  label: {
    ...typography.caption,
    letterSpacing: 1.2
  },
  underline: {
    marginTop: spacing.xs,
    height: 1
  }
});
