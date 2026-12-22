export interface EditingState {
  on: boolean;
  edited: boolean;
}

interface PageEditing {
  stop: (() => void) | null;
  records: MutationRecord[];
}

// Injected into the page: no imports and no outer variables.
export function readEditing(): EditingState {
  const { panoplieEditing } = globalThis as unknown as { panoplieEditing?: PageEditing };
  return {
    on: (panoplieEditing?.stop ?? null) !== null,
    edited: (panoplieEditing?.records.length ?? 0) > 0,
  };
}

// Injected into the page: no imports and no outer variables.
export function startEditing(): void {
  const extension = globalThis as unknown as { panoplieEditing?: PageEditing };
  const editing = (extension.panoplieEditing ??= { stop: null, records: [] });
  if (editing.stop !== null) {
    return;
  }
  const controller = new AbortController();
  // Only what the user types is recorded, not what the scripts of the page change meanwhile.
  let typing = false;
  const observer = new MutationObserver((records) => {
    if (typing) {
      editing.records.push(...records);
    }
  });

  function concernsPage(event: Event): boolean {
    return !event
      .composedPath()
      .some(
        (target) =>
          target instanceof Element &&
          target.getAttributeNames().some((name) => name.startsWith('data-panoplie-')),
      );
  }
  function listen(types: string[], listener: (event: Event) => void): void {
    for (const type of types) {
      document.addEventListener(
        type,
        (event) => {
          if (concernsPage(event)) {
            listener(event);
          }
        },
        { capture: true, signal: controller.signal },
      );
    }
  }
  function isField(event: Event): boolean {
    const [target] = event.composedPath();
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  }

  // A click places the cursor: it must not follow a link, send a form or open a menu.
  listen(['click', 'auxclick', 'submit'], (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  });
  // The page would take the typed letters for its own shortcuts.
  listen(
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'keydown', 'keypress', 'keyup'],
    (event) => event.stopImmediatePropagation(),
  );
  listen(['dragstart', 'drop'], (event) => event.preventDefault());
  listen(['beforeinput'], (event) => {
    if (isField(event)) {
      return;
    }
    if ((event as InputEvent).inputType.startsWith('format')) {
      event.preventDefault();
      return;
    }
    typing = true;
    // Another listener can cancel the input: no "input" event would then follow.
    setTimeout(() => {
      typing = false;
    });
  });
  listen(['input'], (event) => {
    if (!isField(event)) {
      editing.records.push(...observer.takeRecords());
      typing = false;
    }
  });
  // The text alone: the styles of its source would change the page.
  listen(['paste'], (event) => {
    if (!isField(event)) {
      event.preventDefault();
      const text = (event as ClipboardEvent).clipboardData?.getData('text/plain') ?? '';
      document.execCommand('insertText', false, text);
    }
  });

  const previousMode = document.designMode;
  document.designMode = 'on';
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    characterDataOldValue: true,
    attributes: true,
    attributeOldValue: true,
  });
  editing.stop = () => {
    controller.abort();
    observer.disconnect();
    document.designMode = previousMode;
    editing.stop = null;
  };
}

// Injected into the page: no imports and no outer variables.
export function stopEditing(restore: boolean): void {
  const { panoplieEditing } = globalThis as unknown as { panoplieEditing?: PageEditing };
  if (panoplieEditing === undefined) {
    return;
  }
  panoplieEditing.stop?.();
  if (!restore) {
    return;
  }
  // Undone from the last change to the first, so that each one finds the page as it left it.
  for (const record of panoplieEditing.records.reverse()) {
    const { target, addedNodes, removedNodes, nextSibling, previousSibling } = record;
    if (record.type === 'characterData') {
      target.nodeValue = record.oldValue;
      continue;
    }
    // Cutting a link or a block in two takes its id away.
    if (record.type === 'attributes' && record.attributeName !== null) {
      const element = target as Element;
      if (record.oldValue === null) {
        element.removeAttribute(record.attributeName);
      } else {
        element.setAttribute(record.attributeName, record.oldValue);
      }
      continue;
    }
    addedNodes.forEach((node) => {
      if (node.parentNode === target) {
        target.removeChild(node);
      }
    });
    const next =
      nextSibling?.parentNode === target
        ? nextSibling
        : previousSibling?.parentNode === target
          ? previousSibling.nextSibling
          : null;
    removedNodes.forEach((node) => target.insertBefore(node, next));
  }
  panoplieEditing.records = [];
}
