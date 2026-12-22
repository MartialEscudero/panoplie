function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}

function kernel(sigma: number): number[] {
  const reach = Math.ceil(sigma * 3);
  const weights = Array.from({ length: 2 * reach + 1 }, (_, index) =>
    Math.exp(-((index - reach) ** 2) / (2 * sigma ** 2)),
  );
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => weight / total);
}

// Blurs RGBA pixels, along the rows then along the columns. The edges are repeated outwards.
export function gaussianBlur(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  sigma: number,
): Uint8ClampedArray<ArrayBuffer> {
  const weights = kernel(sigma);
  const reach = (weights.length - 1) / 2;
  // Colors weighted by their opacity: a transparent pixel must not darken its neighbors.
  const source = Float32Array.from(pixels, (value, index) =>
    index % 4 === 3 ? value : (value * (pixels[index - (index % 4) + 3] ?? 0)) / 255,
  );

  function pass(from: Float32Array, stepX: number, stepY: number): Float32Array {
    const to = new Float32Array(from.length);
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const target = (y * width + x) * 4;
        weights.forEach((weight, index) => {
          const fromX = clamp(x + (index - reach) * stepX, width - 1);
          const fromY = clamp(y + (index - reach) * stepY, height - 1);
          const position = (fromY * width + fromX) * 4;
          for (let channel = 0; channel < 4; channel += 1) {
            to[target + channel] =
              (to[target + channel] ?? 0) + weight * (from[position + channel] ?? 0);
          }
        });
      }
    }
    return to;
  }

  const blurred = pass(pass(source, 1, 0), 0, 1);
  const result = new Uint8ClampedArray(blurred.length);
  blurred.forEach((value, index) => {
    const alpha = blurred[index - (index % 4) + 3] ?? 0;
    result[index] = index % 4 === 3 ? value : alpha === 0 ? 0 : (value * 255) / alpha;
  });
  return result;
}
