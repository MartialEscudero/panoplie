import { saveLanguage } from './language';

for (const menu of document.querySelectorAll<HTMLDetailsElement>('.language-menu')) {
  document.addEventListener('click', (event) => {
    if (event.target instanceof Node && !menu.contains(event.target)) {
      menu.open = false;
    }
  });
  for (const link of menu.querySelectorAll('a')) {
    link.addEventListener('click', () => saveLanguage(link.lang));
  }
  menu.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) {
      menu.open = false;
    }
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
}
