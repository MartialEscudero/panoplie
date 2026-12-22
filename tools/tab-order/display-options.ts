import { storage } from 'wxt/utils/storage';

export interface DisplayOptions {
  dots: boolean;
  path: boolean;
  boxes: boolean;
}

export const defaultDisplayOptions: DisplayOptions = {
  dots: true,
  path: true,
  boxes: true,
};

export const displayOptions = storage.defineItem<DisplayOptions>('sync:tabOrderDisplay', {
  fallback: defaultDisplayOptions,
});
