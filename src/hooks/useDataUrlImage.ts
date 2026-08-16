import { useEffect, useState } from 'react';

/** Load a data URL into an HTMLImageElement for Konva (undefined until ready). */
export function useDataUrlImage(dataUrl?: string): HTMLImageElement | undefined {
  const [img, setImg] = useState<HTMLImageElement | undefined>();
  useEffect(() => {
    if (!dataUrl) {
      setImg(undefined);
      return;
    }
    const image = new window.Image();
    let active = true;
    image.onload = () => {
      if (active) setImg(image);
    };
    image.src = dataUrl;
    return () => {
      active = false;
      image.onload = null;
    };
  }, [dataUrl]);
  return img;
}
