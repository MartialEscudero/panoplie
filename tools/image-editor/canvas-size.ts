// Under the limits of Chrome, Edge and Firefox: past them, a canvas stays blank with no error.
const maxSide = 32_767;
const maxArea = 120_000_000;

export function fitCanvas(
  width: number,
  height: number,
): { width: number; height: number; ratio: number } {
  const ratio = Math.min(
    1,
    maxSide / Math.max(width, height),
    Math.sqrt(maxArea / (width * height)),
  );
  return {
    width: Math.max(1, Math.floor(width * ratio)),
    height: Math.max(1, Math.floor(height * ratio)),
    ratio,
  };
}
