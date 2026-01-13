export const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve(image));
    image.addEventListener('error', (error) => reject(error));
    image.setAttribute('crossOrigin', 'anonymous');
    image.src = url;
  });

export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  rotation = 0
): Promise<string> {
  const image = await createImage(imageSrc);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    throw new Error('No 2d context');
  }

  const maxSize = Math.max(image.width, image.height);
  const safeArea = 2 * ((maxSize / 2) * Math.sqrt(2));

  // Set canvas size for rotation calculation
  canvas.width = safeArea;
  canvas.height = safeArea;

  ctx.translate(safeArea / 2, safeArea / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.translate(-safeArea / 2, -safeArea / 2);

  ctx.drawImage(
    image,
    safeArea / 2 - image.width * 0.5,
    safeArea / 2 - image.height * 0.5
  );

  const data = ctx.getImageData(0, 0, safeArea, safeArea);

  // Resize logic: Ensure final image isn't too huge for localStorage
  // Max dimension 600px is usually plenty for a phone screen card avatar
  const MAX_DIMENSION = 600;
  let finalWidth = pixelCrop.width;
  let finalHeight = pixelCrop.height;

  if (finalWidth > MAX_DIMENSION || finalHeight > MAX_DIMENSION) {
    const ratio = finalWidth / finalHeight;
    if (finalWidth > finalHeight) {
      finalWidth = MAX_DIMENSION;
      finalHeight = Math.round(MAX_DIMENSION / ratio);
    } else {
      finalHeight = MAX_DIMENSION;
      finalWidth = Math.round(MAX_DIMENSION * ratio);
    }
  }

  canvas.width = finalWidth;
  canvas.height = finalHeight;

  // We need a temp canvas to draw the full rotated data first, then crop/resize? 
  // actually standard approach is to draw from the rotated context.
  // But since we already grabbed ImageData, let's put it on a temp canvas
  
  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = safeArea;
  tempCanvas.height = safeArea;
  const tempCtx = tempCanvas.getContext('2d');
  tempCtx?.putImageData(data, 0, 0);

  // Now draw the cropped portion from tempCanvas to the final sized canvas
  // We calculate the source coordinates relative to the safeArea center
  const srcX = Math.round(0 - safeArea / 2 + image.width * 0.5 - pixelCrop.x) * -1; // This math in original was effectively finding the offset in the rotated space. 
  // Let's simplify: The original `putImageData` approach in the previous code was a bit fragile for resizing.
  // Robust approach:
  
  ctx.drawImage(
      tempCanvas,
      Math.round(safeArea / 2 - image.width * 0.5 + pixelCrop.x), // Source X on temp canvas
      Math.round(safeArea / 2 - image.height * 0.5 + pixelCrop.y), // Source Y on temp canvas
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      finalWidth,
      finalHeight
  );

  // Use 0.7 quality to save space (localStorage has 5MB limit)
  return canvas.toDataURL('image/jpeg', 0.7);
}