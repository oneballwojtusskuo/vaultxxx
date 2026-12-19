export interface CoverCropArea { x: number; y: number; width: number; height: number }

export function coverOutputSize(width: number, height: number) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) throw new Error("Invalid crop size");
  const scale = Math.min(1, 2000 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// Browser APIs only run after an explicit save, never during SSR.
export async function cropCover(url: string, area: CoverCropArea, name: string): Promise<File> {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  if (area.x < 0 || area.y < 0 || area.x + area.width > image.naturalWidth + 1 || area.y + area.height > image.naturalHeight + 1) throw new Error("Invalid crop bounds");
  const size = coverOutputSize(area.width, area.height);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, size.width, size.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => result ? resolve(result) : reject(new Error("Export failed")), "image/webp", 0.92));
  if (blob.size > 10 * 1024 * 1024) throw new Error("Cover too large");
  const extension = blob.type === "image/webp" ? "webp" : "png";
  return new File([blob], `${name.replace(/\.[^.]+$/, "")}-kadr.${extension}`, { type: blob.type });
}
