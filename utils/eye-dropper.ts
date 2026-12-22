interface EyeDropperConstructor {
  new (): { open: () => Promise<{ sRGBHex: string }> };
}

// EyeDropper is missing from TypeScript's DOM types, and from Firefox.
const EyeDropper = (window as { EyeDropper?: EyeDropperConstructor }).EyeDropper;

export const isEyeDropperSupported = EyeDropper !== undefined;

// The color picked anywhere on the screen, or null when the user cancels.
export async function pickScreenColor(): Promise<string | null> {
  if (EyeDropper === undefined) {
    throw new Error('This browser has no EyeDropper.');
  }
  try {
    return (await new EyeDropper().open()).sRGBHex.toLowerCase();
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return null;
    }
    throw error;
  }
}
