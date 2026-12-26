export * from 'shotbrush-core/utils/page-picker';

export const rulerAttribute = 'data-panoplie-ruler';

export function removeRuler(): void {
  document.querySelector(`[${rulerAttribute}]`)?.dispatchEvent(new Event('panoplie-remove'));
}
