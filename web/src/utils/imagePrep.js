// Browser-side image preparation shared by the PII editor and upload flow.
// Nothing here talks to the network: resizing, contrast, blurring and JPEG
// encoding all happen on the user's device.

export const MAX_WIDTH = 1280;
export const JPEG_QUALITY = 0.82;
const CONTRAST = 1.08;
const BRIGHTNESS = 1.02;

export function formatBytes(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '0 KB';
  if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function compressionStats(originalBytes, compressedBytes) {
  const original = Number(originalBytes) > 0 ? Number(originalBytes) : null;
  const compressed = Number(compressedBytes) > 0 ? Number(compressedBytes) : null;
  const savedPercent =
    original && compressed
      ? Math.max(0, Math.min(100, Math.round((1 - compressed / original) * 100)))
      : null;
  return { originalBytes: original, compressedBytes: compressed, savedPercent };
}

// Decode with EXIF orientation applied where the browser supports it.
async function loadBitmap(blob) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' });
      return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close?.() };
    } catch {
      try {
        const bitmap = await createImageBitmap(blob);
        return { image: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close?.() };
      } catch {
        // Fall through to the <img> decoder below.
      }
    }
  }

  const url = URL.createObjectURL(blob);
  try {
    const image = await new Promise((resolve, reject) => {
      const element = new Image();
      element.decoding = 'async';
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error('This image could not be decoded.'));
      element.src = url;
    });
    return {
      image,
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      close: () => {},
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Some older browsers do not implement ctx.filter; boost contrast manually.
function boostContrastPixels(ctx, width, height, contrast, brightness) {
  const frame = ctx.getImageData(0, 0, width, height);
  const data = frame.data;
  for (let i = 0; i < data.length; i += 4) {
    for (let channel = 0; channel < 3; channel += 1) {
      const value = data[i + channel] / 255;
      const stretched = ((value - 0.5) * contrast + 0.5) * brightness;
      data[i + channel] = Math.max(0, Math.min(255, Math.round(stretched * 255)));
    }
  }
  ctx.putImageData(frame, 0, 0);
}

/**
 * Decode the selected image, scale it down to at most 1280px wide (never up),
 * and apply the mild contrast/brightness lift. Returns a canvas that the PII
 * editor uses as its base layer and the final scan encodes as JPEG q0.82.
 */
export async function prepareBlurBase(file) {
  const decoded = await loadBitmap(file);
  try {
    if (!decoded.width || !decoded.height) throw new Error('This image has no readable dimensions.');
    const scale = Math.min(1, MAX_WIDTH / decoded.width);
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot prepare images for blurring.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    const supportsFilter = typeof ctx.filter === 'string';
    if (supportsFilter) ctx.filter = `contrast(${CONTRAST}) brightness(${BRIGHTNESS})`;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(decoded.image, 0, 0, width, height);
    if (supportsFilter) ctx.filter = 'none';
    else boostContrastPixels(ctx, width, height, CONTRAST, BRIGHTNESS);

    return canvas;
  } finally {
    decoded.close();
  }
}

/** Encode a canvas as the final JPEG sent to the Worker. */
export function exportCanvasJpeg(canvas, quality = JPEG_QUALITY) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('This browser could not encode the image.'));
      },
      'image/jpeg',
      quality,
    );
  });
}

/** Convert a JPEG blob into the raw base64 string expected by POST /api/audit. */
export function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const comma = result.indexOf(',');
      if (comma === -1) reject(new Error('Could not encode the image.'));
      else resolve(result.slice(comma + 1));
    };
    reader.onerror = () => reject(new Error('Could not read the compressed image.'));
    reader.readAsDataURL(blob);
  });
}
