# Accessibility

The target is WCAG 2.2 level AA. Panoplie ships accessibility tools, so its own UI must be exemplary: an inaccessible accessibility tool loses all credibility. WCAG is the international reference, and the tools refer to its success criteria.

- Semantic HTML first: `<button>` for actions, `<a>` for navigation only, never a clickable `<div>` or `<span>`. Use ARIA only when native HTML is not enough.
- Set `lang` on every document and on any change of language in the content.
- Logical heading hierarchy with no skipped level, and a unique, relevant `<title>` per page.
- Images: relevant `alt` when informative, `alt=""` when decorative, `aria-hidden="true"` on decorative icons and SVG.
- Forms: an explicit `<label>` for each field, `<fieldset>` and `<legend>` for grouped fields, errors linked with `aria-describedby` and `aria-invalid="true"`.
- Explicit labels on every control and link. Icon-only buttons get an `aria-label`. Announce new tabs for `target="_blank"`.
- Full keyboard navigation in DOM order. No positive `tabindex`. Never remove `outline` without a clear `:focus-visible` style.
- Dialogs and drawers trap focus, close with `Escape` and restore focus to their trigger. Status changes are announced with `aria-live="polite"` or `role="alert"`.
- Contrast of at least 4.5:1 for text and 3:1 for large text and UI components. Never convey information by color alone. Respect `prefers-reduced-motion`. Use `rem` units and stay usable at 200% zoom.
- Data tables use `<caption>` and `<th scope="col|row">`. Never use tables for layout.

The colors that meet these contrasts are in [DESIGN.md](DESIGN.md). What is drawn in the inspected page follows the rules of [TOOLS.md](TOOLS.md#code-injected-into-web-pages): it must never change the accessibility tree being audited.
