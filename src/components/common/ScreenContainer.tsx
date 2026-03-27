import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { PropsWithChildren } from 'react';
import { Platform, StyleProp, StyleSheet, useWindowDimensions, View, ViewStyle } from 'react-native';

import { spacing } from '@/constants/theme';
import { useAppColors } from '@/hooks/useAppColors';

const MOBILE_FRAME_WIDTH = 430;
const DESKTOP_FRAME_WIDTH = 470;
const WIDE_VIEWPORT_BREAKPOINT = 520;
const MOBILE_ASPECT_RATIO = 19.5 / 9;

type ScreenContainerProps = PropsWithChildren<{
  fullBleed?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  safeEdges?: Edge[];
  desktopDeviceFrame?: boolean;
}>;

export default function ScreenContainer({
  children,
  fullBleed = false,
  contentStyle,
  safeEdges,
  desktopDeviceFrame = true
}: ScreenContainerProps) {
  const { width, height } = useWindowDimensions();
  const appColors = useAppColors();
  const isWideViewport = width >= WIDE_VIEWPORT_BREAKPOINT;
  const targetFrameWidth = isWideViewport ? DESKTOP_FRAME_WIDTH : MOBILE_FRAME_WIDTH;
  const frameWidth = Math.min(width, targetFrameWidth);
  const frameHeight = Math.min(height, Math.round(frameWidth * MOBILE_ASPECT_RATIO));
  const showDesktopDeviceFrame = desktopDeviceFrame && Platform.OS === 'web' && isWideViewport;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: appColors.bg }]}
      edges={safeEdges ?? ['top', 'right', 'bottom', 'left']}
    >
      <View style={[styles.shell, isWideViewport && styles.shellWide]}>
        <View
          style={[
            styles.mobileFrame,
            !isWideViewport && styles.mobileFrameFill,
            isWideViewport && styles.mobileFrameFixed,
            isWideViewport && { height: frameHeight },
            showDesktopDeviceFrame && styles.mobileFrameDesktop,
            { width: frameWidth }
          ]}
        >
          <View style={[styles.content, fullBleed && styles.contentFullBleed, contentStyle]}>{children}</View>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    width: '100%'
  },
  shell: {
    flex: 1,
    width: '100%',
    alignItems: 'center'
  },
  shellWide: {
    justifyContent: 'center'
  },
  mobileFrame: {
    alignSelf: 'center'
  },
  mobileFrameFill: {
    flex: 1
  },
  mobileFrameFixed: {
    flexGrow: 0,
    flexShrink: 0
  },
  mobileFrameDesktop: {
    borderRadius: 36,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(16, 19, 24, 0.14)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 36,
    elevation: 8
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
