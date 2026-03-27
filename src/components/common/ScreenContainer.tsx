import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { spacing } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';

const MOBILE_FRAME_MAX_WIDTH = 430;

type ScreenContainerProps = PropsWithChildren<{
  fullBleed?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  safeEdges?: Edge[];
}>;

export default function ScreenContainer({
  children,
  fullBleed = false,
  contentStyle,
  safeEdges
}: ScreenContainerProps) {
  const appColors = useAppColors();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: appColors.bg }]}
      edges={safeEdges ?? ['top', 'right', 'bottom', 'left']}
    >
      <View style={styles.shell}>
        <View style={styles.mobileFrame}>
          <View style={[styles.content, fullBleed && styles.contentFullBleed, contentStyle]}>{children}</View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1
  },
  shell: {
    flex: 1,
    width: '100%',
    alignItems: 'center'
  },
  mobileFrame: {
    flex: 1,
    width: '100%',
    maxWidth: MOBILE_FRAME_MAX_WIDTH
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg
  },
  contentFullBleed: {
    paddingHorizontal: 0,
    paddingVertical: 0
  }
});
