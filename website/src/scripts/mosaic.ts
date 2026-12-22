const tints = ['#ecc79c', '#b5dcca', '#c6d0ef', '#e8c5e3'];
const rows = 10;
const litTime = 260;

const mosaic = document.querySelector<HTMLElement>('.mosaic');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

let columns = 0;
let step = 0;
let lastTile = -1;

function fill(container: HTMLElement): void {
  step = 4 * parseFloat(getComputedStyle(document.documentElement).fontSize);
  const needed = Math.ceil(document.documentElement.clientWidth / step) + 1;
  if (needed === columns) {
    return;
  }
  columns = needed;
  container.style.setProperty('--columns', String(columns));
  container.replaceChildren(
    ...Array.from({ length: columns * rows }, () => {
      const tile = document.createElement('span');
      tile.className = 'mosaic__tile';
      return tile;
    }),
  );
}

function light(container: HTMLElement, x: number, y: number, tint: string, state: string): void {
  const tile = container.children[y * columns + x];
  if (x < 0 || x >= columns || !(tile instanceof HTMLElement)) {
    return;
  }
  const lit = `mosaic__tile--${state}`;
  tile.style.setProperty('--tint', tint);
  tile.classList.add(lit);
  window.setTimeout(() => tile.classList.remove(lit), litTime);
}

function tintAt(x: number, y: number): string {
  return tints[Math.floor((x + y) / 3) % tints.length] ?? '';
}

function followPointer(container: HTMLElement, { pageX, pageY }: PointerEvent): void {
  const gap = step / 8;
  const left = (document.documentElement.clientWidth - (columns * step - gap)) / 2;
  const x = Math.floor((pageX - left) / step);
  const y = Math.floor(pageY / step);
  const index = y * columns + x;
  if (reducedMotion.matches || index === lastTile) {
    return;
  }
  lastTile = index;
  const tint = tintAt(x, y);
  light(container, x, y, tint, 'lit');
  for (const [nextX, nextY] of [
    [x - 1, y],
    [x + 1, y],
    [x, y - 1],
    [x, y + 1],
  ] as const) {
    light(container, nextX, nextY, tint, 'near');
  }
}

// One wave when the page opens, so that the effect can be guessed.
function welcome(container: HTMLElement): void {
  for (let index = 0; index < columns * rows; index += 1) {
    const x = index % columns;
    const y = Math.floor(index / columns);
    if ((x * 5 + y * 3) % 7 === 0) {
      const delay = 250 + Math.abs(x - columns / 2) * 70 + y * 50;
      window.setTimeout(() => light(container, x, y, tintAt(x, y), 'lit'), delay);
    }
  }
}

if (mosaic) {
  fill(mosaic);
  window.addEventListener('resize', () => fill(mosaic));
  window.addEventListener('pointermove', (event) => followPointer(mosaic, event));
  if (!reducedMotion.matches) {
    welcome(mosaic);
  }
}
