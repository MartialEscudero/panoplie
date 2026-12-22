export function fileName(url: string): string {
  const path = URL.canParse(url) ? new URL(url).pathname : url;
  const name = path.split('/').pop() ?? '';
  try {
    return decodeURIComponent(name);
  } catch (error: unknown) {
    if (error instanceof URIError) {
      return name;
    }
    throw error;
  }
}
