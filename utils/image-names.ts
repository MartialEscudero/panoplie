function clean(name: string): string {
  return name
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '-')
    .replace(/^[\s.-]+|[\s.-]+$/g, '')
    .slice(0, 100);
}

function twoDigits(value: number): string {
  return String(value).padStart(2, '0');
}

// The host and the date: "example.com-2026-12-22-14h05".
export function captureName(url: string | undefined, date: Date): string {
  const host = url !== undefined && URL.canParse(url) ? new URL(url).hostname : '';
  const day = `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
  const time = `${twoDigits(date.getHours())}h${twoDigits(date.getMinutes())}`;
  return [clean(host) || 'capture', day, time].join('-');
}

// The name of the file without its extension: the editor adds the one of the chosen format.
export function imageName(fileName: string): string {
  return clean(fileName.replace(/\.[a-z0-9]{1,5}$/i, '')) || 'image';
}
