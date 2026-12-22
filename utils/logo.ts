const stem =
  'M158 216H194A22 22 0 0 1 216 238V382A22 22 0 0 1 194 404H158A22 22 0 0 1 136 382V238A22 22 0 0 1 158 216Z';
const bowl =
  'M158 112H284A100 100 0 0 1 284 312H270A22 22 0 0 1 248 290V262A22 22 0 0 1 270 240H284A28 28 0 0 0 284 184H158A22 22 0 0 1 136 162V134A22 22 0 0 1 158 112Z';

export const logoViewBox = '0 0 512 512';

export const logoShapes = [
  {
    path: 'M128 32H384A96 96 0 0 1 480 128V384A96 96 0 0 1 384 480H128A96 96 0 0 1 32 384V128A96 96 0 0 1 128 32Z',
    fill: '#1F2430',
  },
  { path: stem, fill: '#F4F1EA' },
  { path: bowl, fill: '#B7793F' },
];

export const loaderViewBox = '32 32 448 448';

// The loader draws each line, as wide as its shape, and the shape clips it to its rounded corners.
export const loaderStrokes = [
  { name: 'stem', shape: stem, line: 'M176 404V216', width: 80, color: '#F4F1EA' },
  {
    name: 'bowl',
    shape: bowl,
    line: 'M136 148H284A64 64 0 0 1 284 276H248',
    width: 72,
    color: '#B7793F',
  },
];
