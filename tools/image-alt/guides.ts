import type { Guide } from '@/components/IssueGuides';
import { i18n } from '@/utils/i18n';
import { buildGuides } from '@/utils/issue-guides';

const examples = {
  missing:
    '<img src="sales-2024.png" alt="Sales 2024: up 12% on 2023">\n<img src="ornament.svg" alt="">',
  titleOnly: '<img src="map.png" alt="Map of the shop, 12 Main Street">',
  emptyInControl:
    '<a href="/"><img src="logo.svg" alt="Acme home page"></a>\n\n<button aria-label="Close">\n  <img src="close.svg" alt="">\n</button>',
  unnamed:
    '<svg role="img" aria-label="Sales are rising">...</svg>\n\n<svg aria-hidden="true" focusable="false">...</svg>',
  fileName: '<img src="IMG_2041.jpg" alt="The team at the 2024 kick-off">',
  generic: '<img src="logo.svg" alt="Acme">',
  tooLong:
    '<figure>\n  <img src="chart.png" alt="Sales by region in 2024">\n  <figcaption>North: 42%, South: 31%, West: 27%.</figcaption>\n</figure>',
};

export function guidesFor(found: Iterable<string>): Guide[] {
  return buildGuides(examples, found, (id, part) => i18n.t(`imageAlt.guides.${id}.${part}`));
}
