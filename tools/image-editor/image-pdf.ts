import pdfMake from 'pdfmake';
import { readDataUrl } from './read-data-url';

// A PDF counts in points, 72 per inch, and the web in pixels, 96 per inch.
const pointsPerPixel = 0.75;
// The largest page side that PDF readers accept, in points.
const largestPage = 14_400;

// One page of the size of the image, without margin.
export async function imagePdf(image: Blob, width: number, height: number): Promise<Blob> {
  const ratio = Math.min(pointsPerPixel, largestPage / Math.max(width, height));
  const size = { width: width * ratio, height: height * ratio };
  // The image is already here: a PDF must never start a request.
  pdfMake.setUrlAccessPolicy(() => false);
  return pdfMake
    .createPdf({
      pageSize: size,
      pageMargins: 0,
      info: { creator: 'Panoplie', producer: 'Panoplie' },
      content: [{ image: await readDataUrl(image), ...size, absolutePosition: { x: 0, y: 0 } }],
    })
    .getBlob();
}
