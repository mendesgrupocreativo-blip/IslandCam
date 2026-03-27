import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';

import { darkColors, lightColors } from '@/constants/theme';
import { useUiStore } from '@/store/uiStore';

async function ensureSkiaWebReady() {
  if (Platform.OS !== 'web') {
    return true;
  }

  try {
    const { LoadSkiaWeb } = await import('@shopify/react-native-skia/lib/module/web');
    await LoadSkiaWeb();
    return true;
  } catch (error) {
    console.warn('Skia web no pudo inicializarse, se usara fallback.', error);
    return false;
  }
}

export default function RootLayout() {
  const [skiaWebResolved, setSkiaWebResolved] = useState(Platform.OS !== 'web');
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  const appColors = isDarkMode ? darkColors : lightColors;

  useEffect(() => {
    let isMounted = true;

    ensureSkiaWebReady().then((isReady) => {
      (globalThis as { __ISLAND_SKIA_WEB_READY__?: boolean }).__ISLAND_SKIA_WEB_READY__ = isReady;

      if (isMounted) {
        setSkiaWebResolved(true);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  if (!skiaWebResolved) {
    return (
      <View style={[styles.loadingShell, { backgroundColor: appColors.bg }]}>
        <ActivityIndicator size="small" color={appColors.textSecondary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={isDarkMode ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: appColors.bg },
          animation: 'fade'
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  loadingShell: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8F7F4'
  }
});
