import { X } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { i18n } from '@/utils/i18n';
import { moveFavorite, type ToolId } from '@/utils/tools';
import './favorites-editor.scss';
import { Icon } from './Icon';
import { ToolTile } from './ToolTile';

interface FavoritesEditorProps {
  favorites: ToolId[];
  onOrder: (ids: ToolId[], moved: ToolId) => Promise<void>;
  onRemove: (id: ToolId, index: number) => void;
}

interface Drag {
  id: ToolId;
  left: number;
  top: number;
  width: number;
}

// Under this distance, in pixels, a press is a click.
const dragDistance = 5;

export function favoriteButtonId(id: ToolId): string {
  return `home-favorite-${id}`;
}

function nameOf(id: ToolId): string {
  return i18n.t(`tools.${id}.short`);
}

// The favorites are dragged from place to place. A click on one, then on a place, does the same without dragging.
export function FavoritesEditor({ favorites, onOrder, onRemove }: FavoritesEditorProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const dragging = useRef<AbortController | null>(null);
  // The browser sends a click at the end of a drag.
  const justDragged = useRef(false);
  const [columns, setColumns] = useState(1);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [picked, setPicked] = useState<ToolId | null>(null);
  // Shown until the saved order comes back from the storage.
  const [order, setOrder] = useState<ToolId[] | null>(null);
  const shown = order ?? favorites;
  const chosen = picked !== null && shown.includes(picked) ? picked : null;
  const emptyPlaces = (columns - (shown.length % columns)) % columns;

  useEffect(() => () => dragging.current?.abort(), []);

  // The empty places complete the last row, whatever the width of the panel.
  useEffect(() => {
    const list = listRef.current;
    if (list === null) {
      return;
    }
    const observer = new ResizeObserver(() =>
      setColumns(getComputedStyle(list).gridTemplateColumns.split(' ').length),
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  function save(ids: ToolId[], moved: ToolId): void {
    if (ids.indexOf(moved) === favorites.indexOf(moved)) {
      setOrder(null);
      return;
    }
    setOrder(ids);
    onOrder(ids, moved).finally(() => setOrder(null));
  }

  function placeAt(x: number, y: number): number {
    return [...(listRef.current?.children ?? [])].findIndex((place) => {
      const { left, right, top, bottom } = place.getBoundingClientRect();
      return x >= left && x <= right && y >= top && y <= bottom;
    });
  }

  // Followed on the window: the dragged element itself moves in the page.
  function startDrag(event: PointerEvent<HTMLElement>, id: ToolId): void {
    justDragged.current = false;
    if (event.button !== 0 || !event.isPrimary) {
      return;
    }
    dragging.current?.abort();
    const controller = new AbortController();
    const { signal } = controller;
    dragging.current = controller;
    const { clientX, clientY } = event;
    const { left, top, width } = event.currentTarget.getBoundingClientRect();
    let ids = shown;

    function stop(): void {
      controller.abort();
      setDrag(null);
    }

    function cancel(): void {
      stop();
      setOrder(null);
    }

    window.addEventListener(
      'pointermove',
      (move) => {
        const [x, y] = [move.clientX - clientX, move.clientY - clientY];
        if (!justDragged.current && Math.hypot(x, y) < dragDistance) {
          return;
        }
        justDragged.current = true;
        setPicked(null);
        setDrag({ id, left: left + x, top: top + y, width });
        const place = placeAt(move.clientX, move.clientY);
        const index = Math.min(place, ids.length - 1);
        if (index !== -1 && index !== ids.indexOf(id)) {
          ids = moveFavorite(ids, id, index);
          setOrder(ids);
        }
      },
      { signal },
    );
    window.addEventListener(
      'pointerup',
      () => {
        stop();
        if (justDragged.current) {
          save(ids, id);
        }
      },
      { signal },
    );
    window.addEventListener('pointercancel', cancel, { signal });
    window.addEventListener(
      'keydown',
      (key) => {
        if (key.key === 'Escape') {
          key.preventDefault();
          cancel();
        }
      },
      { signal },
    );
  }

  function placeChosen(index: number): void {
    if (chosen === null) {
      return;
    }
    save(moveFavorite(shown, chosen, index), chosen);
    setPicked(null);
    document.getElementById(`favorites-editor-${chosen}`)?.focus();
  }

  function click(id: ToolId, index: number): void {
    if (justDragged.current) {
      justDragged.current = false;
    } else if (chosen === null || chosen === id) {
      setPicked(chosen === id ? null : id);
    } else {
      placeChosen(index);
    }
  }

  function placeClass(id: ToolId): string {
    const isMoving = id === drag?.id || id === chosen;
    return isMoving
      ? 'favorites-editor__place favorites-editor__place--moving'
      : 'favorites-editor__place';
  }

  return (
    <>
      <p className="favorites-editor__help" aria-live="polite">
        {chosen === null
          ? i18n.t('favorites.orderHelp')
          : i18n.t('favorites.choosePlace', [nameOf(chosen)])}
      </p>
      <ul ref={listRef} className="favorites-editor">
        {shown.map((id, index) => (
          <li key={id} className={placeClass(id)}>
            <button
              id={`favorites-editor-${id}`}
              className={
                id === drag?.id
                  ? 'favorites-editor__tool favorites-editor__tool--away'
                  : 'favorites-editor__tool'
              }
              type="button"
              aria-pressed={id === chosen}
              aria-label={
                chosen === null || chosen === id
                  ? i18n.t('favorites.move', [nameOf(id)])
                  : i18n.t('favorites.placeHere', [nameOf(chosen), nameOf(id)])
              }
              onPointerDown={(event) => startDrag(event, id)}
              onClick={() => click(id, index)}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && chosen !== null) {
                  event.preventDefault();
                  setPicked(null);
                }
              }}
            >
              <ToolTile toolId={id} size="large" />
              {nameOf(id)}
            </button>
            {drag === null && chosen === null && (
              <button
                id={favoriteButtonId(id)}
                className="favorites-editor__remove"
                type="button"
                aria-label={i18n.t('favorites.remove', [nameOf(id)])}
                onClick={() => onRemove(id, index)}
              >
                <Icon icon={X} small />
              </button>
            )}
          </li>
        ))}
        {Array.from({ length: emptyPlaces }, (_, index) => (
          <li
            key={`empty-${index}`}
            className="favorites-editor__place"
            aria-hidden={chosen === null}
          >
            {chosen !== null && (
              <button
                className="favorites-editor__tool"
                type="button"
                aria-label={i18n.t('favorites.placeLast', [nameOf(chosen)])}
                onClick={() => placeChosen(shown.length - 1)}
              />
            )}
          </li>
        ))}
      </ul>
      {drag !== null && (
        <div
          className="favorites-editor__dragged"
          aria-hidden="true"
          style={{ left: drag.left, top: drag.top, width: drag.width }}
        >
          <ToolTile toolId={drag.id} size="large" />
          {nameOf(drag.id)}
        </div>
      )}
    </>
  );
}
