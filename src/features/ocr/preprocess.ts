/**
 * Prepares a photo for OCR (browser only). Not used for the stored photo.
 *
 * Document photos have coloured security patterns, shadows and low contrast,
 * which confuse Tesseract. A greyscale copy with stretched contrast (darkest
 * 2% becomes black, lightest 2% white) reads noticeably better, and small
 * photos are scaled up so letters are large enough to recognise.
 */
export async function prepareForOcr(image: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(image);
  const scale = Math.min(2, Math.max(1, 1800 / bitmap.width));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return canvas;

  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const pixels = context.getImageData(0, 0, width, height);
  const data = pixels.data;

  // 1. Greyscale (perceived brightness) and a brightness histogram.
  const histogram = new Uint32Array(256);
  for (let i = 0; i < data.length; i += 4) {
    const grey = Math.round(
      0.299 * data[i]! + 0.587 * data[i + 1]! + 0.114 * data[i + 2]!,
    );
    data[i] = data[i + 1] = data[i + 2] = grey;
    histogram[grey]!++;
  }

  // 2. Find the 2nd and 98th percentile brightness.
  const total = width * height;
  let low = 0;
  let high = 255;
  for (let seen = 0, v = 0; v < 256; v++) {
    seen += histogram[v]!;
    if (seen >= total * 0.02) {
      low = v;
      break;
    }
  }
  for (let seen = 0, v = 255; v >= 0; v--) {
    seen += histogram[v]!;
    if (seen >= total * 0.02) {
      high = v;
      break;
    }
  }

  // 3. Stretch that range to full black..white.
  const range = Math.max(1, high - low);
  for (let i = 0; i < data.length; i += 4) {
    const stretched = Math.min(
      255,
      Math.max(0, ((data[i]! - low) * 255) / range),
    );
    data[i] = data[i + 1] = data[i + 2] = stretched;
  }

  context.putImageData(pixels, 0, 0);
  return canvas;
}
