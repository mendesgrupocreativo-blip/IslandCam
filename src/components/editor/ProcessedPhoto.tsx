import { Platform } from 'react-native';
import { ProcessedPhotoProps } from '@/components/editor/ProcessedPhoto.native';

const ProcessedPhotoNative = require('./ProcessedPhoto.native').default;
const ProcessedPhotoWeb = require('./ProcessedPhoto.web').default;

function ProcessedPhoto(props: ProcessedPhotoProps) {
  const skiaWebReady = (globalThis as { __ISLAND_SKIA_WEB_READY__?: boolean }).__ISLAND_SKIA_WEB_READY__ ?? false;
  const Component = Platform.OS === 'web' && !skiaWebReady ? ProcessedPhotoWeb : ProcessedPhotoNative;
  return <Component {...props} />;
}

export default ProcessedPhoto;
