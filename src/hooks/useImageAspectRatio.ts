import { useEffect, useState } from 'react';
import { Image } from 'react-native';

const FALLBACK_RATIO = 4 / 5;

export function useImageAspectRatio(uri: string | null) {
  const [aspectRatio, setAspectRatio] = useState(FALLBACK_RATIO);

  useEffect(() => {
    if (!uri) {
      setAspectRatio(FALLBACK_RATIO);
      return;
    }

    let active = true;

    Image.getSize(
      uri,
      (width, height) => {
        if (!active || !width || !height) {
          return;
        }
        setAspectRatio(width / height);
      },
      () => {
        if (active) {
          setAspectRatio(FALLBACK_RATIO);
        }
      }
    );

    return () => {
      active = false;
    };
  }, [uri]);

  return aspectRatio;
}
