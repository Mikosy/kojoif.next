// Browser only.
type Options = { maxSide?: number; quality?: number };

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Shrinks an image to WebP. Falls back to JPEG if the browser can't make WebP
 * (such browsers silently return PNG, which would be far too large for a photo).
 */
export async function shrinkImage(file: File, { maxSide = 1600, quality = 0.8 }: Options = {}): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  const webp = await toBlob(canvas, "image/webp", quality);
  if (webp && webp.type === "image/webp") return webp;
  return (await toBlob(canvas, "image/jpeg", Math.min(0.85, quality + 0.02))) ?? file;
}