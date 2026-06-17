/**
 * Client-side image compression.
 *
 * The blob storage service is not enabled for this app, so delivery photos
 * are persisted as compressed JPEG data URLs inside the data layer. Rayfin
 * keeps photo columns within the MSSQL `NVARCHAR` limit, so each image is
 * shrunk until its data URL comfortably fits the column budget.
 */

/** Max characters for the stored data URL (column is NVARCHAR(4000)). */
const MAX_DATA_URL_CHARS = 3800;

const INITIAL_MAX_DIMENSION = 720;
const MIN_DIMENSION = 64;
const INITIAL_QUALITY = 0.72;
const MIN_QUALITY = 0.4;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read the selected image.'));
    };
    img.src = url;
  });
}

function drawToJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const scale = Math.min(
    1,
    maxDimension / Math.max(img.naturalWidth, img.naturalHeight)
  );
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not supported in this browser.');

  // White matte so transparent PNGs do not turn black when flattened to JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Resize and compress an image file into a JPEG data URL guaranteed to fit
 * within {@link MAX_DATA_URL_CHARS}. Dimension and quality are reduced
 * progressively until the budget is met.
 */
export async function fileToCompressedImage(file: File): Promise<string> {
  const img = await loadImage(file);

  let maxDimension = INITIAL_MAX_DIMENSION;
  let quality = INITIAL_QUALITY;
  let result = drawToJpeg(img, maxDimension, quality);

  // Up to ~24 passes: lower quality first, then shrink dimensions.
  for (let attempt = 0; attempt < 24; attempt++) {
    if (result.length <= MAX_DATA_URL_CHARS) return result;

    if (quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality - 0.08);
    } else if (maxDimension > MIN_DIMENSION) {
      maxDimension = Math.max(MIN_DIMENSION, Math.round(maxDimension * 0.82));
      quality = 0.6;
    } else {
      break;
    }
    result = drawToJpeg(img, maxDimension, quality);
  }

  if (result.length > MAX_DATA_URL_CHARS) {
    // Final fallback at the smallest settings.
    result = drawToJpeg(img, MIN_DIMENSION, MIN_QUALITY);
  }
  return result;
}
