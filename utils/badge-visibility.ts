// Injected into the page: no imports and no outer variables. True when the page has a badge of Panoplie.
export function setBadgesVisible(visible: boolean): boolean {
  const badges = document.querySelectorAll<HTMLElement>(
    '[data-panoplie-badge], [data-panoplie-ruler], panoplie-media-info, panoplie-image-edit',
  );
  badges.forEach((badge) => {
    badge.style.visibility = visible ? 'initial' : 'hidden';
  });
  return badges.length > 0;
}
