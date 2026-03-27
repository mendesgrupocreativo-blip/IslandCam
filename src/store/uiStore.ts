import { create } from 'zustand';

type UiState = {
  isDarkMode: boolean;
  hasSeenWelcome: boolean;
  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
  completeWelcome: () => void;
  resetWelcome: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  isDarkMode: false,
  hasSeenWelcome: false,
  toggleDarkMode: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  setDarkMode: (value) => set({ isDarkMode: value }),
  completeWelcome: () => set({ hasSeenWelcome: true }),
  resetWelcome: () => set({ hasSeenWelcome: false })
}));
