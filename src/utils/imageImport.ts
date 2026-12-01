function encodeCanvasJpeg(sourceCanvas: HTMLCanvasElement, maxChars: number): string {
  let quality = 0.84;
  let dataUrl = sourceCanvas.toDataURL('image/jpeg', quality);
  while (dataUrl.length > maxChars && quality > 0.36) {
    quality -= 0.12;
    dataUrl = sourceCanvas.toDataURL('image/jpeg', quality);
  }
  if (dataUrl.length > maxChars) {
    const scale = 0.7;
    const small = document.createElement('canvas');
    small.width = Math.max(1, Math.round(sourceCanvas.width * scale));
    small.height = Math.max(1, Math.round(sourceCanvas.height * scale));
    const sctx = small.getContext('2d');
    if (sctx) {
      sctx.drawImage(sourceCanvas, 0, 0, small.width, small.height);
      dataUrl = small.toDataURL('image/jpeg', 0.72);
    }
  }
  return dataUrl;
}

export async function compressImageFileToDataUrl(
  file: File,
  maxEdge = 820,
  maxChars = 380000
): Promise<string> {
  // Prefer createImageBitmap because iOS Safari and Android Chrome respect EXIF rotation automatically
  if (typeof window !== 'undefined' && typeof window.createImageBitmap === 'function') {
    try {
      const bitmap = await window.createImageBitmap(file);
      try {
        const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
        const width = Math.max(1, Math.round(bitmap.width * scale));
        const height = Math.max(1, Math.round(bitmap.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(bitmap, 0, 0, width, height);
        return encodeCanvasJpeg(canvas, maxChars);
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall through to HTMLImageElement loader
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported image format'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(img, 0, 0, width, height);
    return encodeCanvasJpeg(canvas, maxChars);
  } catch {
    throw new Error(
      'Could not open that image format. Try JPG, PNG, WebP, or scan the QR code directly from your phone.'
    );
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
