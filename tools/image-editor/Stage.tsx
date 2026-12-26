import {
  memo,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { i18n } from '@/utils/i18n';
import { fullRect, measureText } from './draw';
import {
  alignedEnd,
  clampRect,
  defaultShape,
  moveShape,
  rectBetween,
  rectHandles,
  regularHandle,
  resizeCrop,
  resizeShape,
  shapeBounds,
  shapeHandles,
  shapePath,
  squareEnd,
  strokeWidth,
  type Handle,
  type Point,
  type Rect,
  type Shape,
  type ShapeKind,
  type TextShape,
} from './shapes';
import { BlurView, LensView, ShapeView } from './ShapeView';
import { TextEditor } from './TextEditor';
import { drawnKind, type EditorTool } from './tools';
import './editor-stage.scss';

interface CurrentDrag {
  state: Drag;
  moved: boolean;
  start: Point;
  at: Point;
  // Also kept here: a quick drag can end before the last draft is on screen.
  result: Shape | null;
}

type Drag =
  | { kind: 'create'; shape: Shape; from: Point; trail: Point[] }
  | { kind: 'move'; shape: Shape; from: Point }
  | { kind: 'resize'; shape: Shape; from: Point; handle: Handle }
  | { kind: 'crop'; rect: Rect; from: Point; handle: Handle | null };

export interface CropState {
  rect: Rect;
  ratio: number | null;
}

interface StageProps {
  image: HTMLCanvasElement;
  scale: number;
  zoom: number;
  view: Rect;
  surface: CSSProperties;
  shapes: Shape[];
  tool: EditorTool;
  selectedId: number | null;
  crop: CropState | null;
  editedText: TextShape | null;
  newShape: (kind: ShapeKind, at: Point) => Shape;
  onAdd: (shape: Shape) => void;
  onAddSelected: (shape: Shape) => void;
  onChange: (shape: Shape, merge?: string) => void;
  onRemove: (id: number) => void;
  onSelect: (id: number | null) => void;
  onEditText: (shape: TextShape) => void;
  onTextDone: (text: string, focusTaken: boolean) => void;
  onCrop: (rect: Rect) => void;
  onCropDone: (apply: boolean) => void;
}

const arrowKeys: Partial<Record<string, Point>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

// In screen pixels: a shorter move is a click.
const dragDistance = 4;

// Regular, while Shift is held: a straight stroke, an aligned arrow, a square or a circle.
function drawTo(shape: Shape, trail: Point[], from: Point, to: Point, regular: boolean): Shape {
  switch (shape.kind) {
    case 'arrow':
      return { ...shape, from, to: regular ? alignedEnd(from, to) : to };
    case 'pen':
    case 'highlight':
      return { ...shape, points: regular ? [from, to] : trail };
    case 'text':
    case 'step':
      return { ...shape, at: to };
    case 'lens':
      return { ...shape, rect: rectBetween(from, squareEnd(from, to)) };
    default:
      return { ...shape, rect: rectBetween(from, regular ? squareEnd(from, to) : to) };
  }
}

function thirdsPath({ x, y, width, height }: Rect): string {
  return [1 / 3, 2 / 3]
    .map((part) => `M${x + width * part} ${y}v${height}M${x} ${y + height * part}h${width}`)
    .join('');
}

export function Stage({
  image,
  scale,
  zoom,
  view,
  surface,
  shapes,
  tool,
  selectedId,
  crop,
  editedText,
  newShape,
  onAdd,
  onAddSelected,
  onChange,
  onRemove,
  onSelect,
  onEditText,
  onTextDone,
  onCrop,
  onCropDone,
}: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<CurrentDrag | null>(null);
  const [draft, setDraft] = useState<Shape | null>(null);

  // The canvas of the image is shown as it is: a copy would double the memory of a long capture.
  useEffect(() => {
    imageRef.current?.replaceChildren(image);
  }, [image]);

  const drawn =
    draft === null
      ? shapes
      : shapes.some(({ id }) => id === draft.id)
        ? shapes.map((shape) => (shape.id === draft.id ? draft : shape))
        : [...shapes, draft];
  const visible = drawn.filter(({ id }) => id !== editedText?.id);
  const selected = crop === null ? (visible.find(({ id }) => id === selectedId) ?? null) : null;
  const blurs = visible.filter((shape) => shape.kind === 'blur');
  const viewBox = `${view.x} ${view.y} ${view.width} ${view.height}`;
  const line = 1 / zoom;

  function imagePoint(event: PointerEvent): Point {
    const box = rootRef.current?.getBoundingClientRect() ?? { left: 0, top: 0 };
    return {
      x: (event.clientX - box.left) / zoom + view.x,
      y: (event.clientY - box.top) / zoom + view.y,
    };
  }

  function dragAt(target: Element, at: Point): Drag | null {
    const handle = (target.getAttribute('data-handle') as Handle | null) ?? null;
    if (crop !== null) {
      return { kind: 'crop', rect: crop.rect, from: at, handle };
    }
    if (handle !== null && selected !== null) {
      return { kind: 'resize', shape: selected, from: at, handle };
    }
    const shapeId = target.closest('[data-shape]')?.getAttribute('data-shape');
    const touched = shapes.find(({ id }) => String(id) === shapeId);
    const drawn = drawnKind(tool);
    if (
      touched !== undefined &&
      (tool === 'select' || (drawn !== null && touched.kind === 'text'))
    ) {
      return { kind: 'move', shape: touched, from: at };
    }
    return drawn === null
      ? null
      : { kind: 'create', shape: newShape(drawn, at), from: at, trail: [at] };
  }

  function start(event: PointerEvent): void {
    if (event.button !== 0 || editedText !== null) {
      return;
    }
    const at = imagePoint(event);
    const state = dragAt(event.target as Element, at);
    if (state === null) {
      onSelect(null);
      return;
    }
    rootRef.current?.setPointerCapture(event.pointerId);
    drag.current = {
      state,
      moved: false,
      start: { x: event.clientX, y: event.clientY },
      at,
      result: null,
    };
    if (state.kind === 'move') {
      onSelect(state.shape.id);
    } else if (state.kind === 'create') {
      onSelect(null);
    }
  }

  function move(event: PointerEvent): void {
    const current = drag.current;
    if (current === null) {
      return;
    }
    const { start: from } = current;
    current.moved ||= Math.hypot(event.clientX - from.x, event.clientY - from.y) >= dragDistance;
    if (!current.moved) {
      return;
    }
    current.at = imagePoint(event);
    if (current.state.kind === 'create') {
      current.state.trail.push(current.at);
    }
    followDrag(event.shiftKey);
  }

  function followDrag(regular: boolean): void {
    if (drag.current === null || !drag.current.moved) {
      return;
    }
    const { state, at } = drag.current;
    const [dx, dy] = [at.x - state.from.x, at.y - state.from.y];
    if (state.kind === 'crop') {
      const bounds = fullRect(image);
      onCrop(
        state.handle === null
          ? clampRect({ ...state.rect, x: state.rect.x + dx, y: state.rect.y + dy }, bounds)
          : resizeCrop(state.rect, state.handle, at, crop?.ratio ?? null, bounds),
      );
    } else if (state.kind === 'create') {
      showDraft(drawTo(state.shape, [...state.trail], state.from, at, regular));
    } else if (state.kind === 'move') {
      showDraft(moveShape(state.shape, dx, dy));
    } else {
      const to = regular ? regularHandle(state.shape, state.handle, at) : at;
      showDraft(resizeShape(state.shape, state.handle, to));
    }
  }

  function showDraft(shape: Shape): void {
    if (drag.current !== null) {
      drag.current.result = shape;
    }
    setDraft(shape);
  }

  function end(): void {
    const current = drag.current;
    drag.current = null;
    setDraft(null);
    if (current === null || current.state.kind === 'crop') {
      return;
    }
    const { state, result } = current;
    if (state.kind !== 'create') {
      if (result !== null) {
        onChange(result);
      } else if (state.shape.kind === 'text' && tool === 'text') {
        onEditText(state.shape);
      }
      return;
    }
    add(result ?? defaultShape(state.shape, state.from, scale));
  }

  function add(shape: Shape): void {
    if (shape.kind === 'text') {
      onEditText(shape);
    } else {
      onAdd(shape);
    }
  }

  function cancelDrag(): void {
    drag.current = null;
    setDraft(null);
  }

  // The middle of what is on screen: where a shape added with the keyboard can be seen.
  function visibleCenter(): Point {
    const box = rootRef.current?.getBoundingClientRect();
    const frame = rootRef.current?.closest('.editor__frame')?.getBoundingClientRect();
    if (box === undefined || frame === undefined) {
      return { x: view.x + view.width / 2, y: view.y + view.height / 2 };
    }
    const middle = (from: number, to: number, outerFrom: number, outerTo: number) =>
      (Math.max(from, outerFrom) + Math.min(to, outerTo)) / 2 - from;
    return {
      x: view.x + middle(box.left, box.right, frame.left, frame.right) / zoom,
      y: view.y + middle(box.top, box.bottom, frame.top, frame.bottom) / zoom,
    };
  }

  function moveWithKeys(direction: Point, resize: boolean): boolean {
    const step = 5 * scale;
    const [dx, dy] = [direction.x * step, direction.y * step];
    if (crop !== null) {
      const { rect, ratio } = crop;
      const bounds = fullRect(image);
      const corner = { x: rect.x + rect.width + dx, y: rect.y + rect.height + dy };
      const handle = ratio !== null && direction.y !== 0 ? 'bottom' : 'bottom-right';
      onCrop(
        resize
          ? resizeCrop(rect, handle, corner, ratio, bounds)
          : clampRect({ ...rect, x: rect.x + dx, y: rect.y + dy }, bounds),
      );
      return true;
    }
    if (selected === null) {
      return false;
    }
    const handle = shapeHandles(selected).at(-1);
    if (!resize) {
      onChange(moveShape(selected, dx, dy), `move-${selected.id}`);
    } else if (handle !== undefined) {
      const to = { x: handle.at.x + dx, y: handle.at.y + dy };
      onChange(resizeShape(selected, handle.handle, to), `resize-${selected.id}`);
    }
    return true;
  }

  function confirm(): boolean {
    const drawn = drawnKind(tool);
    if (crop !== null) {
      onCropDone(true);
    } else if (selected?.kind === 'text') {
      onEditText(selected);
    } else if (drawn !== null) {
      const at = visibleCenter();
      const shape = defaultShape(newShape(drawn, at), at, scale);
      // Selected, unlike a shape drawn with the pointer: the arrow keys place it next.
      if (shape.kind === 'text') {
        onEditText(shape);
      } else {
        onAddSelected(shape);
      }
    } else {
      return false;
    }
    return true;
  }

  function pressKey(event: KeyboardEvent): boolean {
    const direction = arrowKeys[event.key];
    if (direction !== undefined) {
      return moveWithKeys(direction, event.shiftKey);
    }
    if (event.key === 'Enter') {
      return confirm();
    }
    if (event.key === 'Escape') {
      if (crop !== null) {
        onCropDone(false);
      } else {
        cancelDrag();
        onSelect(null);
      }
      return true;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && selected !== null) {
      onRemove(selected.id);
      rootRef.current?.focus();
      return true;
    }
    return false;
  }

  return (
    // eslint-disable-next-line jsx-a11y-x/no-noninteractive-element-interactions
    <div
      ref={rootRef}
      id="editor-stage"
      className={`editor-stage editor-stage--${tool === 'text' || drawnKind(tool) === null ? tool : 'draw'}`}
      role="application"
      aria-label={i18n.t('imageEditor.stage', [
        String(Math.round(view.width)),
        String(Math.round(view.height)),
      ])}
      aria-describedby="editor-stage-help"
      // eslint-disable-next-line jsx-a11y-x/no-noninteractive-tabindex
      tabIndex={0}
      style={{ ...surface, width: view.width * zoom, height: view.height * zoom }}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={cancelDrag}
      onDoubleClick={() => {
        if (selected?.kind === 'text') {
          onEditText(selected);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Shift') {
          followDrag(true);
        }
        if (!event.ctrlKey && !event.metaKey && !event.altKey && pressKey(event)) {
          event.preventDefault();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === 'Shift') {
          followDrag(false);
        }
      }}
    >
      <div className="editor-stage__layers">
        <div
          ref={imageRef}
          className="editor-stage__picture"
          style={{
            left: -view.x * zoom,
            top: -view.y * zoom,
            width: image.width * zoom,
            height: image.height * zoom,
          }}
        />
        {blurs.map((shape) => (
          <BlurView key={shape.id} shape={shape} image={image} scale={scale} view={view} />
        ))}
        {visible.map(
          (shape) =>
            shape.kind === 'lens' && (
              <LensView
                key={shape.id}
                shape={shape}
                blurs={blurs}
                image={image}
                scale={scale}
                zoom={zoom}
                view={view}
              />
            ),
        )}
        <svg className="editor-stage__shapes" viewBox={viewBox} preserveAspectRatio="none">
          {visible.map((shape) => (
            <ShapeItem
              key={shape.id}
              shape={shape}
              scale={scale}
              zoom={zoom}
              selectable={tool === 'select'}
              movable={tool === 'select' || (tool === 'text' && shape.kind === 'text')}
              selected={shape.id === selectedId}
              onSelect={onSelect}
            />
          ))}
          {crop !== null && (
            <path
              className="editor-stage__shade"
              fillRule="evenodd"
              d={`M0 0h${image.width}v${image.height}h${-image.width}ZM${crop.rect.x} ${crop.rect.y}h${crop.rect.width}v${crop.rect.height}h${-crop.rect.width}Z`}
            />
          )}
        </svg>
      </div>
      <svg
        className="editor-stage__selection"
        viewBox={viewBox}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {selected !== null && selected.kind !== 'arrow' && (
          <Outline rect={shapeBounds(selected, scale, measureText)} line={line} />
        )}
        {selected !== null && <Handles handles={shapeHandles(selected)} line={line} />}
        {crop !== null && (
          <>
            <path className="editor-stage__thirds" d={thirdsPath(crop.rect)} strokeWidth={line} />
            <Outline rect={crop.rect} line={line} />
            <Handles handles={rectHandles(crop.rect, true)} line={line} />
          </>
        )}
      </svg>
      {editedText !== null && (
        <TextEditor
          key={editedText.id}
          shape={editedText}
          scale={scale}
          zoom={zoom}
          view={view}
          onDone={onTextDone}
        />
      )}
    </div>
  );
}

interface ShapeItemProps {
  shape: Shape;
  scale: number;
  zoom: number;
  selectable: boolean;
  movable: boolean;
  selected: boolean;
  onSelect: (id: number) => void;
}

// Not drawn again while another shape follows the pointer.
const ShapeItem = memo(function ShapeItem({
  shape,
  scale,
  zoom,
  selectable,
  movable,
  selected,
  onSelect,
}: ShapeItemProps) {
  const bounds = shapeBounds(shape, scale, measureText);
  // Thin strokes stay easy to catch, at any zoom.
  const reach = 16 / zoom;
  return (
    <g
      className={
        movable ? 'editor-stage__shape editor-stage__shape--movable' : 'editor-stage__shape'
      }
      data-shape={shape.id}
      {...(selectable && {
        tabIndex: 0,
        role: 'button',
        'aria-pressed': selected,
        'aria-label': i18n.t(`imageEditor.tools.${shape.kind}`),
        onFocus: () => onSelect(shape.id),
      })}
    >
      {shape.kind !== 'blur' && <ShapeView shape={shape} scale={scale} />}
      {shape.kind === 'arrow' || shape.kind === 'pen' || shape.kind === 'highlight' ? (
        <path
          d={shapePath(shape, scale)}
          fill="none"
          stroke="transparent"
          strokeWidth={Math.max(strokeWidth(shape, scale), reach)}
        />
      ) : (
        <rect {...bounds} fill="transparent" />
      )}
    </g>
  );
});

function Outline({ rect, line }: { rect: Rect; line: number }) {
  return (
    <>
      <rect {...rect} className="editor-stage__outline" strokeWidth={3 * line} />
      <rect
        {...rect}
        className="editor-stage__outline editor-stage__outline--inner"
        strokeWidth={line}
      />
    </>
  );
}

function Handles({ handles, line }: { handles: { handle: Handle; at: Point }[]; line: number }) {
  return handles.map(({ handle, at }) => (
    <g key={handle} className={`editor-stage__handle editor-stage__handle--${handle}`}>
      <circle
        className="editor-stage__handle-dot"
        cx={at.x}
        cy={at.y}
        r={6 * line}
        strokeWidth={2 * line}
      />
      <circle data-handle={handle} cx={at.x} cy={at.y} r={13 * line} fill="transparent" />
    </g>
  ));
}
