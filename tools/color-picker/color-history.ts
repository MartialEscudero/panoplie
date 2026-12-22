import { storage } from 'wxt/utils/storage';
import { addColor, knownColors } from './history';

export const colorHistory = storage.defineItem<unknown>('sync:colorHistory', {
  fallback: [],
});

export async function saveColor(hex: string): Promise<void> {
  const history = knownColors(await colorHistory.getValue());
  await colorHistory.setValue(addColor(history, hex));
}
