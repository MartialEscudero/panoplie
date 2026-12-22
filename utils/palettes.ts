export const palettes = ['atelier', 'ardoise', 'contrast'] as const;

export type Palette = (typeof palettes)[number];
