import * as ImagePicker from 'expo-image-picker';

type PickerResult =
  | { status: 'success'; uri: string; uris: string[] }
  | { status: 'cancelled' }
  | { status: 'error'; message: string };

const deniedMessage = 'Necesitamos acceso a la galeria para importar tu foto.';
const deniedCameraMessage = 'Necesitamos acceso a la camara para tomar tu foto.';

export async function pickImageFromGallery(): Promise<PickerResult> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      return { status: 'error', message: deniedMessage };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsEditing: false,
      allowsMultipleSelection: true,
      orderedSelection: true,
      selectionLimit: 24
    });

    if (result.canceled) {
      return { status: 'cancelled' };
    }

    const uris = result.assets.map((asset) => asset.uri).filter(Boolean);
    const firstUri = uris[0];

    if (!firstUri) {
      return { status: 'error', message: 'No pudimos leer la imagen seleccionada.' };
    }

    return { status: 'success', uri: firstUri, uris };
  } catch {
    return { status: 'error', message: 'Ocurrio un error al abrir la galeria.' };
  }
}

export async function takePhotoFromCamera(): Promise<PickerResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();

    if (!permission.granted) {
      return { status: 'error', message: deniedCameraMessage };
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 1,
      allowsEditing: false
    });

    if (result.canceled) {
      return { status: 'cancelled' };
    }

    const asset = result.assets[0];
    if (!asset?.uri) {
      return { status: 'error', message: 'No pudimos leer la foto tomada.' };
    }

    return { status: 'success', uri: asset.uri, uris: [asset.uri] };
  } catch {
    return { status: 'error', message: 'Ocurrio un error al abrir la camara.' };
  }
}
