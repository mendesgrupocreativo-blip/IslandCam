import { create } from 'zustand';
import { Platform } from 'react-native';

import { clampAdjustmentValue } from '@/constants/editorAdjustments';
import { presets } from '@/data/presets';
import { getPresetLutId } from '@/services/lutService';
import {
  AdjustmentKey,
  DEFAULT_EDITOR_ADJUSTMENTS,
  DEFAULT_HSL_ADJUSTMENTS,
  EditorAdjustments,
  EditorImageState,
  EditorTab,
  GrainType,
  HslAdjustments,
  HslChannel,
  HslGroup
} from '@/types/editor';
import { LutId } from '@/types/lut';

const RECENT_IMAGES_STORAGE_KEY = 'island-cam-recent-images-v1';
const RECIPES_STORAGE_KEY = 'island-cam-recipes-v1';
const MAX_RECENT_IMAGES = Platform.OS === 'web' ? 36 : 120;

type StoredImageRecipe = {
  selectedPresetId: string | null;
  selectedLutId: LutId;
  presetIntensity: number;
  adjustments: EditorAdjustments;
  hslAdjustments: HslAdjustments;
  grainType: GrainType;
};

type RecipeMap = Record<string, StoredImageRecipe>;

const normalizeUriKey = (uri: string) => {
  const safe = (uri || '').trim();
  if (!safe) {
    return '';
  }

  const withoutFragment = safe.split('#')[0] ?? safe;
  const withoutQuery = withoutFragment.split('?')[0] ?? withoutFragment;
  const slashNormalized = withoutQuery.replace(/\\/g, '/');

  try {
    return decodeURIComponent(slashNormalized);
  } catch {
    return slashNormalized;
  }
};

const getUriToken = (uri: string) => {
  const normalized = normalizeUriKey(uri);
  if (!normalized) {
    return '';
  }

  const token = normalized.split('/').pop() ?? normalized;
  return token.toLowerCase();
};

const findRecipeByUri = (recipes: RecipeMap, uri: string): StoredImageRecipe | null => {
  if (!uri) {
    return null;
  }

  if (recipes[uri]) {
    return recipes[uri];
  }

  const normalized = normalizeUriKey(uri);
  if (normalized && recipes[normalized]) {
    return recipes[normalized];
  }

  const byNormalized = Object.keys(recipes).find((key) => normalizeUriKey(key) === normalized);
  if (byNormalized) {
    return recipes[byNormalized];
  }

  const token = getUriToken(uri);
  if (!token) {
    return null;
  }

  const tokenMatches = Object.keys(recipes).filter((key) => getUriToken(key) === token);
  if (tokenMatches.length === 1) {
    return recipes[tokenMatches[0]];
  }

  return null;
};

const assignRecipeForUri = (recipes: RecipeMap, uri: string, recipe: StoredImageRecipe) => {
  const nextRecipe = cloneRecipe(recipe);
  recipes[uri] = nextRecipe;

  const normalized = normalizeUriKey(uri);
  if (normalized) {
    recipes[normalized] = cloneRecipe(recipe);
  }
};

const cloneHslAdjustments = (hsl: HslAdjustments): HslAdjustments => ({
  red: { ...hsl.red },
  orange: { ...hsl.orange },
  yellow: { ...hsl.yellow },
  green: { ...hsl.green },
  aqua: { ...hsl.aqua },
  blue: { ...hsl.blue },
  purple: { ...hsl.purple },
  magenta: { ...hsl.magenta }
});

const cloneRecipe = (recipe: StoredImageRecipe): StoredImageRecipe => ({
  selectedPresetId: recipe.selectedPresetId,
  selectedLutId: recipe.selectedLutId,
  presetIntensity: recipe.presetIntensity,
  grainType: recipe.grainType,
  adjustments: { ...recipe.adjustments },
  hslAdjustments: cloneHslAdjustments(recipe.hslAdjustments)
});

const readRecentImagesFromStorage = () => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return [] as string[];
  }

  try {
    const raw = window.localStorage.getItem(RECENT_IMAGES_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((value): value is string => typeof value === 'string').slice(0, MAX_RECENT_IMAGES);
  } catch {
    return [];
  }
};

const readRecipesFromStorage = (): RecipeMap => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(RECIPES_STORAGE_KEY);
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return {};
    }

    return parsed as RecipeMap;
  } catch {
    return {};
  }
};

const persistRecentImages = (uris: string[]) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return;
  }

  try {
    const normalized = uris.slice(0, MAX_RECENT_IMAGES);
    window.localStorage.setItem(RECENT_IMAGES_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // fallback when storage quota is tight on web
    for (let size = Math.min(24, uris.length); size >= 1; size -= 1) {
      try {
        window.localStorage.setItem(RECENT_IMAGES_STORAGE_KEY, JSON.stringify(uris.slice(0, size)));
        return;
      } catch {
        // keep trying with fewer images
      }
    }
  }
};

const persistRecipes = (recipes: RecipeMap) => {
  if (Platform.OS !== 'web' || typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(RECIPES_STORAGE_KEY, JSON.stringify(recipes));
  } catch {
    // ignore storage quota errors
  }
};

const normalizeRecentImages = (uris: string[]) =>
  uris
    .filter((uri) => Boolean(uri))
    .filter((uri, index, arr) => arr.indexOf(uri) === index)
    .slice(0, MAX_RECENT_IMAGES);

type EditorState = {
  activeTab: EditorTab;
  selectedPresetId: string | null;
  selectedLutId: LutId;
  presetIntensity: number;
  image: EditorImageState;
  recentImages: string[];
  recipesByUri: RecipeMap;
  copiedRecipe: StoredImageRecipe | null;
  adjustments: EditorAdjustments;
  grainType: GrainType;
  hslAdjustments: HslAdjustments;
  activeHslGroup: HslGroup;
  setActiveTab: (tab: EditorTab) => void;
  selectPreset: (presetId: string) => void;
  setSelectedLut: (lutId: LutId) => void;
  setPresetIntensity: (value: number) => void;
  setAdjustment: (key: AdjustmentKey, value: number) => void;
  setAdjustments: (partial: Partial<EditorAdjustments>) => void;
  setGrainType: (grainType: GrainType) => void;
  setActiveHslGroup: (group: HslGroup) => void;
  setHslAdjustment: (group: HslGroup, channel: HslChannel, value: number) => void;
  resetAdjustments: () => void;
  setImageLoading: () => void;
  setImageIdle: () => void;
  setImageSuccess: (uri: string) => void;
  appendRecentImages: (uris: string[]) => void;
  removeRecentImage: (uri: string) => void;
  saveRecipeForUri: (uri: string) => void;
  setCurrentRecipeForUris: (uris: string[]) => void;
  copyRecipeFromUri: (uri: string) => boolean;
  applyCopiedRecipeToUris: (uris: string[]) => void;
  clearCopiedRecipe: () => void;
  setImageError: (message: string) => void;
  clearImageError: () => void;
  openRecentImage: (uri: string) => void;
};

const clampHsl = (value: number) => Math.max(-100, Math.min(100, value));
const clampPresetIntensity = (value: number) => Math.max(0, Math.min(100, value));
const DEFAULT_PRESET_INTENSITY = 7;
const initialRecentImages = readRecentImagesFromStorage();
const initialRecipes = readRecipesFromStorage();

const buildRecipeFromState = (state: EditorState): StoredImageRecipe => ({
  selectedPresetId: state.selectedPresetId,
  selectedLutId: state.selectedLutId,
  presetIntensity: state.presetIntensity,
  grainType: state.grainType,
  adjustments: { ...state.adjustments },
  hslAdjustments: cloneHslAdjustments(state.hslAdjustments)
});

export const useEditorStore = create<EditorState>((set, get) => ({
  activeTab: 'Presets',
  selectedPresetId: presets[0]?.id ?? null,
  selectedLutId: getPresetLutId(presets[0]?.id ?? null),
  presetIntensity: DEFAULT_PRESET_INTENSITY,
  image: {
    uri: null,
    status: 'idle',
    error: null
  },
  recentImages: initialRecentImages,
  recipesByUri: initialRecipes,
  copiedRecipe: null,
  adjustments: DEFAULT_EDITOR_ADJUSTMENTS,
  grainType: 'classic',
  hslAdjustments: DEFAULT_HSL_ADJUSTMENTS,
  activeHslGroup: 'blue',
  setActiveTab: (tab) => set({ activeTab: tab }),
  selectPreset: (presetId) =>
    set({
      selectedPresetId: presetId,
      selectedLutId: getPresetLutId(presetId),
      presetIntensity: DEFAULT_PRESET_INTENSITY,
      adjustments: DEFAULT_EDITOR_ADJUSTMENTS,
      grainType: 'classic',
      hslAdjustments: DEFAULT_HSL_ADJUSTMENTS
    }),
  setSelectedLut: (lutId) => set({ selectedLutId: lutId }),
  setPresetIntensity: (value) => set({ presetIntensity: clampPresetIntensity(value) }),
  setAdjustment: (key, value) =>
    set((state) => ({
      adjustments: {
        ...state.adjustments,
        [key]: clampAdjustmentValue(key, value)
      }
    })),
  setAdjustments: (partial) =>
    set((state) => ({
      adjustments: {
        ...state.adjustments,
        ...(Object.fromEntries(
          (Object.entries(partial) as Array<[AdjustmentKey, number | undefined]>).map(([key, value]) => [
            key,
            clampAdjustmentValue(key, value ?? 0)
          ])
        ) as Partial<EditorAdjustments>)
      }
    })),
  setGrainType: (grainType) => set({ grainType }),
  setActiveHslGroup: (group) => set({ activeHslGroup: group }),
  setHslAdjustment: (group, channel, value) =>
    set((state) => ({
      hslAdjustments: {
        ...state.hslAdjustments,
        [group]: {
          ...state.hslAdjustments[group],
          [channel]: clampHsl(value)
        }
      }
    })),
  resetAdjustments: () =>
    set({
      adjustments: DEFAULT_EDITOR_ADJUSTMENTS,
      grainType: 'classic',
      hslAdjustments: DEFAULT_HSL_ADJUSTMENTS,
      presetIntensity: DEFAULT_PRESET_INTENSITY
    }),
  setImageLoading: () => set((state) => ({ image: { ...state.image, status: 'loading', error: null } })),
  setImageIdle: () =>
    set((state) => ({
      image: {
        ...state.image,
        status: state.image.uri ? 'loaded' : 'idle',
        error: null
      }
    })),
  setImageSuccess: (uri) =>
    set((state) => {
      const nextRecent = normalizeRecentImages([uri, ...state.recentImages]);
      persistRecentImages(nextRecent);

      return {
        image: {
          uri,
          status: 'loaded',
          error: null
        },
        recentImages: nextRecent
      };
    }),
  appendRecentImages: (uris) =>
    set((state) => {
      const nextRecent = normalizeRecentImages([...uris, ...state.recentImages]);
      persistRecentImages(nextRecent);
      return { recentImages: nextRecent };
    }),
  removeRecentImage: (uri) =>
    set((state) => {
      const nextRecent = state.recentImages.filter((item) => item !== uri);
      persistRecentImages(nextRecent);

      const nextRecipes = { ...state.recipesByUri };
      delete nextRecipes[uri];
      const normalized = normalizeUriKey(uri);
      if (normalized) {
        delete nextRecipes[normalized];
      }
      persistRecipes(nextRecipes);

      const shouldClearActiveImage = state.image.uri === uri;
      return {
        recentImages: nextRecent,
        recipesByUri: nextRecipes,
        image: shouldClearActiveImage
          ? {
              uri: null,
              status: 'idle',
              error: null
            }
          : state.image
      };
    }),
  saveRecipeForUri: (uri) =>
    set((state) => {
      if (!uri) {
        return {};
      }

      const nextRecipes = { ...state.recipesByUri };
      assignRecipeForUri(nextRecipes, uri, buildRecipeFromState(state));
      persistRecipes(nextRecipes);

      return {
        recipesByUri: nextRecipes
      };
    }),
  setCurrentRecipeForUris: (uris) =>
    set((state) => {
      const uniqueUris = normalizeRecentImages(uris);
      if (uniqueUris.length === 0) {
        return {};
      }

      const recipe = buildRecipeFromState(state);
      const nextRecipes = { ...state.recipesByUri };
      uniqueUris.forEach((uri) => {
        assignRecipeForUri(nextRecipes, uri, recipe);
      });
      persistRecipes(nextRecipes);

      return {
        recipesByUri: nextRecipes
      };
    }),
  copyRecipeFromUri: (uri) => {
    const state = get();
    const recipe = findRecipeByUri(state.recipesByUri, uri);
    if (!recipe) {
      const currentImageUri = state.image.uri;
      const isSameImage =
        Boolean(currentImageUri) && normalizeUriKey(currentImageUri ?? '') === normalizeUriKey(uri);

      if (!isSameImage) {
        return false;
      }

      const fallbackRecipe = buildRecipeFromState(state);
      const nextRecipes = { ...state.recipesByUri };
      assignRecipeForUri(nextRecipes, uri, fallbackRecipe);
      persistRecipes(nextRecipes);

      set({
        recipesByUri: nextRecipes,
        copiedRecipe: cloneRecipe(fallbackRecipe)
      });
      return true;
    }

    set({ copiedRecipe: cloneRecipe(recipe) });
    return true;
  },
  applyCopiedRecipeToUris: (uris) =>
    set((state) => {
      if (!state.copiedRecipe) {
        return {};
      }

      const uniqueUris = normalizeRecentImages(uris);
      if (uniqueUris.length === 0) {
        return {};
      }

      const nextRecipes = { ...state.recipesByUri };
      uniqueUris.forEach((uri) => {
        assignRecipeForUri(nextRecipes, uri, state.copiedRecipe!);
      });
      persistRecipes(nextRecipes);

      return {
        recipesByUri: nextRecipes
      };
    }),
  clearCopiedRecipe: () => set({ copiedRecipe: null }),
  setImageError: (message) =>
    set((state) => ({
      image: {
        ...state.image,
        status: 'error',
        error: message
      }
    })),
  clearImageError: () =>
    set((state) => ({
      image: {
        ...state.image,
        error: null,
        status: state.image.uri ? 'loaded' : 'idle'
      }
    })),
  openRecentImage: (uri) =>
    set((state) => {
      const nextRecent = normalizeRecentImages([uri, ...state.recentImages.filter((item) => item !== uri)]);
      persistRecentImages(nextRecent);

      const recipe = findRecipeByUri(state.recipesByUri, uri);

      return {
        image: {
          uri,
          status: 'loaded',
          error: null
        },
        recentImages: nextRecent,
        ...(recipe
          ? {
              selectedPresetId: recipe.selectedPresetId,
              selectedLutId: recipe.selectedLutId,
              presetIntensity: recipe.presetIntensity,
              adjustments: { ...recipe.adjustments },
              hslAdjustments: cloneHslAdjustments(recipe.hslAdjustments),
              grainType: recipe.grainType
            }
          : {})
      };
    })
}));
