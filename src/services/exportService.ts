import { Platform } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import { combinePresetAndAdjustments, combinePresetAndHslAdjustments } from '@/services/presetEngine';
import { EditorAdjustments, GrainType, HslAdjustments } from '@/types/editor';

type ExportResult =
  | { status: 'success'; message: string; uri?: string }
  | { status: 'denied'; message: string; uri?: string }
  | { status: 'error'; message: string; uri?: string };

const WEB_PERSIST_MAX_EDGE = 1400;
const WEB_PERSIST_QUALITY = 0.84;

const dedupeUris = (uris: string[]) => uris.filter(Boolean).filter((uri, index, list) => list.indexOf(uri) === index);

async function blobToDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
        return;
      }
      reject(new Error('No pudimos convertir la imagen.'));
    };
    reader.onerror = () => reject(new Error('No pudimos leer el blob.'));
    reader.readAsDataURL(blob);
  });
}

async function blobToCompressedDataUri(blob: Blob): Promise<string> {
  const objectUrl = URL.createObjectURL(blob);

  try {
    const image = await loadImageElement(objectUrl);
    const width = Number(image.naturalWidth || image.width || 0);
    const height = Number(image.naturalHeight || image.height || 0);

    if (!width || !height) {
      return blobToDataUri(blob);
    }

    const scale = Math.min(1, WEB_PERSIST_MAX_EDGE / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const context = canvas.getContext('2d');
    if (!context) {
      return blobToDataUri(blob);
    }

    context.drawImage(image, 0, 0, targetWidth, targetHeight);
    return canvas.toDataURL('image/jpeg', WEB_PERSIST_QUALITY);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function toPersistableWebUri(uri: string): Promise<string> {
  if (!uri || uri.startsWith('data:image/')) {
    return uri;
  }

  try {
    const response = await fetch(uri);
    if (!response.ok) {
      return uri;
    }

    const blob = await response.blob();
    if (!blob.type.startsWith('image/')) {
      return uri;
    }

    try {
      return await blobToCompressedDataUri(blob);
    } catch {
      return await blobToDataUri(blob);
    }
  } catch {
    return uri;
  }
}

export async function saveImageToGallery(fileUri: string): Promise<ExportResult> {
  try {
    const permission = await MediaLibrary.requestPermissionsAsync();
    if (!permission.granted) {
      return {
        status: 'denied',
        message: permission.canAskAgain
          ? 'Permiso denegado. Debes aceptar acceso a Fotos para guardar.'
          : 'Permiso bloqueado. Activalo desde Ajustes para guardar en galeria.'
      };
    }

    const asset = await MediaLibrary.createAssetAsync(fileUri);
    const existingAlbum = await MediaLibrary.getAlbumAsync('Island Cam');
    if (existingAlbum) {
      await MediaLibrary.addAssetsToAlbumAsync([asset], existingAlbum, false);
    } else {
      await MediaLibrary.createAlbumAsync('Island Cam', asset, false);
    }

    return {
      status: 'success',
      message: 'Imagen guardada en la galeria (album Island Cam).',
      uri: asset.uri
    };
  } catch {
    return { status: 'error', message: 'No pudimos guardar la imagen. Intenta de nuevo.' };
  }
}

export async function loadIslandCamGalleryUris(limit = 120): Promise<string[]> {
  if (Platform.OS === 'web') {
    return [];
  }

  try {
    const permission = await MediaLibrary.getPermissionsAsync();
    if (!permission.granted) {
      return [];
    }

    const album = await MediaLibrary.getAlbumAsync('Island Cam');
    if (!album) {
      return [];
    }

    const result = await MediaLibrary.getAssetsAsync({
      album,
      first: limit,
      mediaType: [MediaLibrary.MediaType.photo]
    });

    return result.assets.map((asset) => asset.uri).filter(Boolean);
  } catch {
    return [];
  }
}

export async function ingestUrisToIslandCamLibrary(uris: string[]): Promise<string[]> {
  const uniqueInput = dedupeUris(uris);
  if (uniqueInput.length === 0) {
    return [];
  }

  if (Platform.OS === 'web') {
    const persistedUris = await Promise.all(uniqueInput.map((uri) => toPersistableWebUri(uri)));
    return dedupeUris(persistedUris);
  }

  try {
    const currentPermission = await MediaLibrary.getPermissionsAsync();
    const permission = currentPermission.granted ? currentPermission : await MediaLibrary.requestPermissionsAsync();
    if (!permission.granted) {
      return uniqueInput;
    }

    let album = await MediaLibrary.getAlbumAsync('Island Cam');
    const persistedUris: string[] = [];

    for (const uri of uniqueInput) {
      try {
        const asset = await MediaLibrary.createAssetAsync(uri);

        if (album) {
          await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
        } else {
          album = await MediaLibrary.createAlbumAsync('Island Cam', asset, false);
        }

        persistedUris.push(asset.uri || uri);
      } catch {
        persistedUris.push(uri);
      }
    }

    return dedupeUris(persistedUris);
  } catch {
    return uniqueInput;
  }
}


export async function deleteIslandCamLibraryUri(uri: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return true;
  }

  try {
    const permission = await MediaLibrary.requestPermissionsAsync();
    if (!permission.granted) {
      return false;
    }

    const album = await MediaLibrary.getAlbumAsync('Island Cam');
    if (!album) {
      return false;
    }

    const assets = await MediaLibrary.getAssetsAsync({
      album,
      first: 300,
      mediaType: [MediaLibrary.MediaType.photo]
    });

    const target = assets.assets.find((asset) => asset.uri === uri);
    if (!target) {
      return false;
    }

    return await MediaLibrary.deleteAssetsAsync([target.id]);
  } catch {
    return false;
  }
}
export function downloadImageOnWeb(base64Data: string, filename: string): ExportResult {
  if (Platform.OS !== 'web') {
    return { status: 'error', message: 'La descarga web no esta disponible en este dispositivo.' };
  }

  try {
    const cleanBase64 = base64Data.replace(/^data:image\/[a-zA-Z]+;base64,/, '');
    const dataUri = `data:image/jpeg;base64,${cleanBase64}`;

    const link = document.createElement('a');
    link.href = dataUri;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { status: 'success', message: 'Descarga iniciada en tu navegador.', uri: dataUri };
  } catch {
    return { status: 'error', message: 'No se pudo iniciar la descarga en navegador.' };
  }
}

export function downloadDataUriOnWeb(dataUri: string, filename: string): ExportResult {
  if (Platform.OS !== 'web') {
    return { status: 'error', message: 'La descarga web no esta disponible en este dispositivo.' };
  }

  try {
    const link = document.createElement('a');
    link.href = dataUri;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { status: 'success', message: 'Descarga iniciada en tu navegador.', uri: dataUri };
  } catch {
    return { status: 'error', message: 'No se pudo iniciar la descarga en navegador.' };
  }
}

export async function downloadImageUriOnWeb(uri: string, filename: string): Promise<ExportResult> {
  if (Platform.OS !== 'web') {
    return { status: 'error', message: 'La descarga web no esta disponible en este dispositivo.' };
  }

  try {
    if (uri.startsWith('data:image/')) {
      return downloadDataUriOnWeb(uri, filename);
    }

    try {
      const response = await fetch(uri);
      if (response.ok) {
        const blob = await response.blob();
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        return { status: 'success', message: 'Descarga iniciada en tu navegador.', uri };
      }
    } catch {
      // Fallback to direct URI download below.
    }

    const link = document.createElement('a');
    link.href = uri;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return { status: 'success', message: 'Descarga iniciada en tu navegador.', uri };
  } catch {
    return { status: 'error', message: 'No se pudo descargar la imagen desde el navegador.' };
  }
}

type WebEditedExportInput = {
  uri: string;
  filename: string;
  adjustments: EditorAdjustments;
  hslAdjustments: HslAdjustments;
  grainType?: GrainType;
  selectedPresetId: string | null;
  presetIntensity: number;
};

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

function buildWebFilterModel({
  adjustments,
  hslAdjustments,
  selectedPresetId,
  presetIntensity
}: Omit<WebEditedExportInput, 'uri' | 'filename' | 'grainType'>) {
  const mergedAdjustments = combinePresetAndAdjustments(adjustments, selectedPresetId, presetIntensity);
  const mergedHslAdjustments = combinePresetAndHslAdjustments(hslAdjustments, selectedPresetId, presetIntensity);

  const aquaBlueHue = (mergedHslAdjustments.aqua.hue + mergedHslAdjustments.blue.hue) / 2;
  const aquaBlueSaturation = (mergedHslAdjustments.aqua.saturation + mergedHslAdjustments.blue.saturation) / 2;
  const aquaBlueLuminance = (mergedHslAdjustments.aqua.luminance + mergedHslAdjustments.blue.luminance) / 2;

  const hazePositive = clamp(mergedAdjustments.haze / 100, 0, 1);
  const hazeNegative = clamp((-mergedAdjustments.haze) / 100, 0, 1);
  const focusBoost = clamp(mergedAdjustments.focus / 100, 0, 1);
  const temperature = clamp(mergedAdjustments.temperature / 100, -1, 1);
  const shadows = clamp(mergedAdjustments.shadows / 100, -1, 1);
  const highlights = clamp(mergedAdjustments.highlights / 100, -1, 1);
  const sharpness = clamp(mergedAdjustments.sharpness / 100, -1, 1);

  const brightness =
    1 +
    mergedAdjustments.exposure / 170 +
    shadows * 0.24 +
    highlights * 0.1 +
    hazePositive * 0.18 -
    hazeNegative * 0.05;

  const contrast =
    1 +
    mergedAdjustments.contrast / 140 +
    highlights * 0.22 -
    shadows * 0.18 +
    sharpness * 0.2 -
    hazePositive * 0.34 +
    hazeNegative * 0.35 +
    focusBoost * 0.12;

  const saturation =
    1 + mergedAdjustments.saturation / 130 + aquaBlueSaturation / 320 - hazePositive * 0.26 + hazeNegative * 0.08 + Math.max(temperature, 0) * 0.04;

  const hueRotate = aquaBlueHue * 0.9 - temperature * 8;
  const grayscale = clamp((-aquaBlueSaturation + -aquaBlueLuminance) / 360, 0, 0.42);
  const blur = Math.max(0, mergedAdjustments.blur / 22 + Math.max(-sharpness, 0) * 0.8 - focusBoost * 1.6);
  const sepia = Math.max(0, temperature) * 0.28;

  const coolCastOpacity = Math.min(0.24, Math.max(0, (-aquaBlueSaturation - aquaBlueHue * 0.2) / 220));
  const hazeOverlayOpacity = clamp(mergedAdjustments.haze / 100, 0, 1) * 0.34;
  const highlightsOverlayOpacity = Math.max(0, highlights) * 0.14;
  const shadowsOverlayOpacity = Math.max(0, -shadows) * 0.18;
  const warmOverlayOpacity = Math.max(0, temperature) * 0.28;
  const coolOverlayOpacity = Math.max(0, -temperature) * 0.24;
  const vignetteOpacity = clamp(mergedAdjustments.vignette / 100, 0, 1) * 0.68;

  const filter =
    `brightness(${brightness.toFixed(3)}) ` +
    `contrast(${contrast.toFixed(3)}) ` +
    `saturate(${saturation.toFixed(3)}) ` +
    `hue-rotate(${hueRotate.toFixed(1)}deg) ` +
    `sepia(${sepia.toFixed(3)}) ` +
    `grayscale(${grayscale.toFixed(3)}) ` +
    `blur(${blur.toFixed(2)}px)`;

  return {
    filter,
    coolCastOpacity,
    hazeOverlayOpacity,
    highlightsOverlayOpacity,
    shadowsOverlayOpacity,
    warmOverlayOpacity,
    coolOverlayOpacity,
    vignetteOpacity,
    mergedAdjustments
  };
}

function applyWebGrain(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  grain: number,
  grainSize: number,
  grainDensity: number,
  grainType: GrainType
) {
  if (grain <= 0) {
    return;
  }

  const size = clamp(grainSize / 100, 0, 1);
  const density = clamp(grainDensity / 100, 0, 1);
  const amount = clamp(grain / 100, 0, 1);

  const cell = Math.max(1, Math.round(1 + size * (grainType === 'rough' ? 9 : grainType === 'classic' ? 6 : 4)));
  const chance = clamp(0.14 + density * 0.8, 0.08, 0.95);
  const alpha = clamp(0.07 + amount * 0.34, 0.02, 0.48);

  context.save();

  for (let y = 0; y < height; y += cell) {
    for (let x = 0; x < width; x += cell) {
      if (Math.random() > chance) {
        continue;
      }

      const random = Math.random() - 0.5;
      const amplitude = grainType === 'rough' ? 130 : grainType === 'classic' ? 92 : 66;
      const shade = clamp(Math.round(128 + random * amplitude), 0, 255);
      context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, ${alpha.toFixed(3)})`;
      context.fillRect(x, y, cell, cell);
    }
  }

  context.restore();
}

function applyWebVignette(context: CanvasRenderingContext2D, width: number, height: number, opacity: number) {
  if (opacity <= 0) {
    return;
  }

  const radius = Math.max(width, height) * 0.72;
  const gradient = context.createRadialGradient(width / 2, height / 2, radius * 0.35, width / 2, height / 2, radius);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, `rgba(0,0,0,${clamp(opacity, 0, 1).toFixed(3)})`);

  const previousComposite = context.globalCompositeOperation;
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.globalCompositeOperation = previousComposite;
}

function fillWithBlend(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  color: string,
  opacity: number,
  blend: GlobalCompositeOperation
) {
  if (opacity <= 0) {
    return;
  }

  const previousComposite = context.globalCompositeOperation;
  const previousAlpha = context.globalAlpha;

  context.globalCompositeOperation = blend;
  context.globalAlpha = opacity;
  context.fillStyle = color;
  context.fillRect(0, 0, width, height);

  context.globalCompositeOperation = previousComposite;
  context.globalAlpha = previousAlpha;
}

async function loadImageElement(uri: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = uri;
  });
}

export async function downloadEditedImageOnWeb(input: WebEditedExportInput): Promise<ExportResult> {
  if (Platform.OS !== 'web') {
    return { status: 'error', message: 'La exportacion web no esta disponible en este dispositivo.' };
  }

  try {
    const image = await loadImageElement(input.uri);
    const width = Number(image.naturalWidth || image.width || 0);
    const height = Number(image.naturalHeight || image.height || 0);

    if (!width || !height) {
      return { status: 'error', message: 'No pudimos leer las dimensiones de la imagen.' };
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) {
      return { status: 'error', message: 'No pudimos inicializar el lienzo de exportacion.' };
    }

    const {
      filter,
      coolCastOpacity,
      hazeOverlayOpacity,
      highlightsOverlayOpacity,
      shadowsOverlayOpacity,
      warmOverlayOpacity,
      coolOverlayOpacity,
      vignetteOpacity,
      mergedAdjustments
    } = buildWebFilterModel(input);

    context.filter = filter;
    context.drawImage(image, 0, 0, width, height);
    context.filter = 'none';

    fillWithBlend(context, width, height, '#FFFFFF', hazeOverlayOpacity, 'screen');
    fillWithBlend(context, width, height, '#FFF8EC', highlightsOverlayOpacity, 'screen');
    fillWithBlend(context, width, height, '#141414', shadowsOverlayOpacity, 'multiply');
    fillWithBlend(context, width, height, '#FFB36B', warmOverlayOpacity, 'soft-light');
    fillWithBlend(context, width, height, '#7AA8D8', coolOverlayOpacity, 'soft-light');
    fillWithBlend(context, width, height, '#6E918A', coolCastOpacity, 'color');

    applyWebVignette(context, width, height, vignetteOpacity);

    applyWebGrain(
      context,
      width,
      height,
      mergedAdjustments.grain,
      mergedAdjustments.grainSize,
      mergedAdjustments.grainDensity,
      input.grainType ?? 'classic'
    );

    const dataUri = canvas.toDataURL('image/jpeg', 0.95);
    return downloadDataUriOnWeb(dataUri, input.filename);
  } catch {
    return { status: 'error', message: 'No pudimos renderizar la imagen editada en web.' };
  }
}

