import { darkColors, lightColors } from '@/constants/theme';
import { useUiStore } from '@/store/uiStore';

export function useAppColors() {
  const isDarkMode = useUiStore((state) => state.isDarkMode);
  return isDarkMode ? darkColors : lightColors;
}

