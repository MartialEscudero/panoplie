import { Minus, Plus, Redo2, Undo2, type LucideIcon } from 'lucide-react';
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react';
import { Icon, Logo } from '@/components/Icon';
import { StatusText, type Status } from '@/components/StatusText';
import { Tooltip } from '@/components/Tooltip';
import { downloadBlob } from '@/utils/download';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { useStoredValue } from '@/utils/use-stored-value';
import { imageName } from '@/utils/image-names';
import {
  defaultBackdrop,
  exportSize,
  framedSize,
  marginWidth,
  shadowOf,
  type Backdrop,
} from './backdrop';
import { drawExport, fullRect } from './draw';
import { ExportActions } from './ExportActions';
import {
  defaultExportChoice,
  encodeImage,
  exportChoice,
  findFormat,
  type ExportChoice,
  type ExportScale,
} from './formats';
import { changeHistory, startHistory, type Drawing } from './history';
import type { EditedImage } from './load';
import { OptionsBar } from './OptionsBar';
import {
  nextId,
  nextStep,
  pixelRect,
  rectWithRatio,
  type Point,
  type Rect,
  type Shape,
  type ShapeKind,
  type TextShape,
} from './shapes';
import { Stage } from './Stage';
import { Toolbar } from './Toolbar';
import {
  cropRatios,
  defaultStyle,
  editorTools,
  type CropRatioId,
  type DrawingStyle,
  type EditorTool,
} from './tools';
import { firstZoom, nextZoom, zoomValue, type Zoom } from './zoom';
import './editor.scss';

// The space kept around the image, in pixels: the handles stay visible at its edges.
const framePadding = 32;

interface CropDraft {
  rect: Rect;
  ratioId: CropRatioId;
}

function ratioOf(id: CropRatioId): number | null {
  return cropRatios.find((ratio) => ratio.id === id)?.value ?? null;
}

function styledShape(shape: Shape, style: Partial<DrawingStyle>): Shape {
  if (shape.kind === 'blur') {
    return { ...shape, strength: style.strength ?? shape.strength };
  }
  const color = shape.kind === 'highlight' ? style.highlightColor : style.color;
  const styled = { ...shape, color: color ?? shape.color, size: style.size ?? shape.size };
  return styled.kind === 'lens'
    ? { ...styled, magnification: style.magnification ?? styled.magnification }
    : styled;
}

// The shadow around the image, the same as in the exported one.
function imageSurface(margin: number, shadow: boolean): CSSProperties {
  const { color, offset, blur } = shadowOf(margin);
  return {
    background: 'transparent',
    boxShadow: shadow ? `0 ${offset}px ${blur}px ${color}` : 'none',
  };
}

function focusStage(): void {
  document.getElementById('editor-stage')?.focus();
}

function zoomClass(active: boolean): string {
  return active
    ? 'button button--quiet editor__zoom-choice editor__zoom-choice--active'
    : 'button button--quiet editor__zoom-choice';
}

export function Editor({ image }: { image: EditedImage }) {
  const { canvas, scale } = image;
  const [history, dispatch] = useReducer(
    changeHistory,
    { crop: fullRect(canvas), shapes: [], backdrop: defaultBackdrop },
    startHistory,
  );
  const [saved, setSaved] = useState<Drawing | null>(null);
  const [tool, setTool] = useState<EditorTool>('arrow');
  const [style, setStyle] = useState(defaultStyle);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [crop, setCrop] = useState<CropDraft | null>(null);
  const [editedText, setEditedText] = useState<TextShape | null>(null);
  const [zoom, setZoom] = useState<Zoom>(() => firstZoom(canvas));
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const [name, setName] = useState(image.name);
  const [status, setStatus] = useState<Status | null>(
    image.notice === null ? null : { isError: false, message: image.notice },
  );
  const [busy, setBusy] = useState(false);
  const storedChoice = useStoredValue(exportChoice);
  const [choice, setChoice] = useState<ExportChoice | null>(null);
  const [exportScale, setExportScale] = useState<ExportScale>('100');
  const currentChoice = choice ?? storedChoice.value ?? defaultExportChoice;
  const frameRef = useRef<HTMLDivElement>(null);
  const anchor = useRef<Point | null>(null);

  const drawing = history.present;
  const selected = drawing.shapes.find(({ id }) => id === selectedId) ?? null;
  const view = crop === null ? drawing.crop : fullRect(canvas);
  const margin = marginWidth(drawing.backdrop, scale);
  const shownMargin = crop === null ? margin : 0;
  const zoomed = zoomValue(zoom, framedSize(view, shownMargin), frame);
  const exportRatio = Number(exportScale) / 100;
  const exportedSize = exportSize(drawing.crop, margin, exportRatio);
  const isDirty =
    drawing !== saved || editedText !== null || (crop !== null && crop.rect !== drawing.crop);

  useEffect(() => {
    const element = frameRef.current;
    if (element === null) {
      return;
    }
    // The space of the vertical scroll bar is always reserved, and the horizontal one is not counted.
    const measure = () =>
      setFrame({
        width: element.clientWidth - 2 * framePadding,
        height: element.offsetHeight - 2 * framePadding,
      });
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Zooming keeps the same point of the image in the middle of the frame, or under the pointer.
  useLayoutEffect(() => {
    const element = frameRef.current;
    const point = anchor.current;
    anchor.current = null;
    if (element !== null && point !== null) {
      element.scrollLeft = point.x * element.scrollWidth - element.clientWidth / 2;
      element.scrollTop = point.y * element.scrollHeight - element.clientHeight / 2;
    }
  }, [zoomed]);

  function changeZoom(next: Zoom): void {
    const element = frameRef.current;
    if (element !== null) {
      anchor.current = {
        x: (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth,
        y: (element.scrollTop + element.clientHeight / 2) / element.scrollHeight,
      };
    }
    setZoom(next);
  }

  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const next = zoomed * Math.exp(-event.deltaY / 300);
      changeZoom(Math.min(8, Math.max(0.05, next)));
    }
  });

  useEffect(() => {
    const element = frameRef.current;
    // React listens to the wheel passively, which cannot stop the browser from zooming the page.
    element?.addEventListener('wheel', onWheel, { passive: false });
    return () => element?.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    if (!isDirty) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isDirty]);

  function change(shapes: Shape[], merge?: string): void {
    dispatch({ type: 'change', drawing: { ...drawing, shapes }, merge });
    setStatus(null);
  }

  function replace(shape: Shape, merge?: string): void {
    change(
      drawing.shapes.map((current) => (current.id === shape.id ? shape : current)),
      merge,
    );
  }

  function add(shape: Shape): void {
    change([...drawing.shapes, shape]);
  }

  function remove(id: number): void {
    change(drawing.shapes.filter((shape) => shape.id !== id));
    setSelectedId(null);
    setStatus({ isError: false, message: i18n.t('imageEditor.removed') });
  }

  function newShape(kind: ShapeKind, at: Point): Shape {
    const base = { id: nextId(drawing.shapes), size: style.size, color: style.color };
    switch (kind) {
      case 'arrow':
        return { ...base, kind, from: at, to: at };
      case 'pen':
        return { ...base, kind, points: [at] };
      case 'highlight':
        return { ...base, kind, color: style.highlightColor, points: [at] };
      case 'text':
        return { ...base, kind, at, text: '' };
      case 'step':
        return { ...base, kind, at, number: nextStep(drawing.shapes) };
      case 'lens':
        return {
          ...base,
          kind,
          magnification: style.magnification,
          rect: { ...at, width: 0, height: 0 },
        };
      case 'blur':
        return {
          id: base.id,
          kind,
          strength: style.strength,
          rect: { ...at, width: 0, height: 0 },
        };
      default:
        return { ...base, kind, rect: { ...at, width: 0, height: 0 } };
    }
  }

  function changeStyle(next: Partial<DrawingStyle>): void {
    setStyle({ ...style, ...next });
    if (selected !== null) {
      replace(styledShape(selected, next), `style-${selected.id}-${Object.keys(next).join()}`);
    }
  }

  function changeBackdrop(next: Partial<Backdrop>): void {
    const backdrop = { ...drawing.backdrop, ...next };
    dispatch({
      type: 'change',
      drawing: { ...drawing, backdrop },
      merge: `backdrop-${Object.keys(next).join()}`,
    });
    setStatus(null);
  }

  function endText(text: string, focusTaken: boolean): void {
    if (editedText === null) {
      return;
    }
    const isNew = drawing.shapes.every(({ id }) => id !== editedText.id);
    const shape = { ...editedText, text };
    setEditedText(null);
    if (text.trim() === '') {
      if (!isNew) {
        remove(shape.id);
      }
    } else if (isNew) {
      add(shape);
    } else if (text !== editedText.text) {
      replace(shape);
    }
    if (!focusTaken) {
      focusStage();
    }
  }

  function chooseTool(next: EditorTool): void {
    setTool(next);
    setSelectedId(null);
    setCrop(next === 'crop' ? { rect: drawing.crop, ratioId: 'free' } : null);
  }

  function changeCropRatio(ratioId: CropRatioId): void {
    if (crop === null) {
      return;
    }
    const ratio = ratioOf(ratioId);
    const rect = ratio === null ? crop.rect : rectWithRatio(crop.rect, ratio, fullRect(canvas));
    setCrop({ rect, ratioId });
  }

  function endCrop(apply: boolean): void {
    if (apply && crop !== null) {
      const rect = pixelRect(crop.rect, fullRect(canvas));
      dispatch({ type: 'change', drawing: { ...drawing, crop: rect } });
      setZoom(firstZoom(rect));
    }
    setCrop(null);
    setTool('select');
    focusStage();
  }

  function travel(type: 'undo' | 'redo'): void {
    dispatch({ type });
    setSelectedId(null);
    // The focused shape can be the one that disappears.
    if (document.activeElement?.closest('[data-shape]')) {
      focusStage();
    }
  }

  function exported(format: ExportChoice): Promise<Blob> {
    // JPEG has no transparency, and a PDF holds one: without a background, it would turn black.
    const background = format.format === 'jpeg' || format.format === 'pdf' ? '#ffffff' : null;
    return encodeImage(drawExport(canvas, drawing, scale, exportRatio, background), format);
  }

  function finish(work: Promise<void>, done: string, failed: 'copyError' | 'downloadError'): void {
    const exportedDrawing = drawing;
    setBusy(true);
    setStatus(null);
    work
      .then(
        () => {
          setSaved(exportedDrawing);
          setStatus({ isError: false, message: done });
        },
        (error: unknown) =>
          setStatus({
            isError: true,
            message: i18n.t(`imageEditor.${failed}`, [errorMessage(error)]),
          }),
      )
      .finally(() => setBusy(false));
  }

  async function copyImage(): Promise<void> {
    if (typeof ClipboardItem === 'undefined') {
      throw new Error(i18n.t('imageEditor.copyUnsupported'));
    }
    // The promise goes in the item: the browser only allows the copy right after the click.
    await navigator.clipboard.write([
      new ClipboardItem({ 'image/png': exported({ format: 'png', quality: 100 }) }),
    ]);
  }

  async function downloadImage(): Promise<void> {
    const { extension } = findFormat(currentChoice.format);
    downloadBlob(
      await exported(currentChoice),
      `${imageName(`${name}.${extension}`)}.${extension}`,
    );
  }

  const copy = () => finish(copyImage(), i18n.t('imageEditor.copied'), 'copyError');
  const download = () =>
    finish(
      downloadImage(),
      i18n.t('imageEditor.downloaded', [findFormat(currentChoice.format).label]),
      'downloadError',
    );

  function saveChoice(next: ExportChoice): void {
    setChoice(next);
    exportChoice.setValue(next).catch((error: unknown) =>
      setStatus({
        isError: true,
        message: i18n.t('imageEditor.choiceError', [errorMessage(error)]),
      }),
    );
  }

  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent) => {
    const inField =
      event.target instanceof HTMLTextAreaElement ||
      (event.target instanceof HTMLInputElement && event.target.type === 'text');
    if (inField || !(event.ctrlKey || event.metaKey) || event.altKey || crop !== null) {
      return;
    }
    const key = event.key.toLowerCase();
    if (key === 'z') {
      travel(event.shiftKey ? 'redo' : 'undo');
    } else if (key === 'y') {
      travel('redo');
    } else if (key === 'c' && window.getSelection()?.isCollapsed !== false && !busy) {
      copy();
    } else {
      return;
    }
    event.preventDefault();
  });

  useEffect(() => {
    document.addEventListener('keydown', onShortcut);
    return () => document.removeEventListener('keydown', onShortcut);
  }, []);

  // Single letters only work while the focus is in the workspace (WCAG 2.1.4).
  function onLetter(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey || editedText !== null) {
      return;
    }
    const chosen = editorTools.find(({ key }) => key === event.key.toUpperCase());
    if (chosen !== undefined) {
      event.preventDefault();
      chooseTool(chosen.id);
    }
  }

  return (
    <div className="editor">
      <header className="editor__header">
        <span className="editor__logo">
          <Logo />
        </span>
        <h1 className="visually-hidden">{i18n.t('imageEditor.title')}</h1>
        <label className="visually-hidden" htmlFor="editor-name">
          {i18n.t('imageEditor.fileName')}
        </label>
        <input
          id="editor-name"
          className="editor__name"
          type="text"
          spellCheck={false}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <ExportActions
          choice={currentChoice}
          exportScale={exportScale}
          size={exportedSize}
          busy={busy || crop !== null}
          onChoice={saveChoice}
          onExportScale={setExportScale}
          onCopy={copy}
          onDownload={download}
        />
      </header>
      {/* eslint-disable-next-line jsx-a11y-x/no-static-element-interactions */}
      <div className="editor__workspace" onKeyDown={onLetter}>
        <Toolbar tool={tool} onChange={chooseTool} />
        <div className="editor__main">
          <OptionsBar
            tool={tool}
            selected={selected}
            style={style}
            crop={crop}
            backdrop={drawing.backdrop}
            onStyle={changeStyle}
            onRemove={() => {
              if (selected !== null) {
                remove(selected.id);
                focusStage();
              }
            }}
            onCropRatio={changeCropRatio}
            onCropDone={endCrop}
            onBackdrop={changeBackdrop}
          />
          <main ref={frameRef} className="editor__frame">
            <p id="editor-stage-help" className="visually-hidden">
              {i18n.t('imageEditor.stageHelp')}
            </p>
            {frame.width > 0 && (
              <div
                className="editor__backdrop"
                style={
                  shownMargin > 0
                    ? { padding: shownMargin * zoomed, background: drawing.backdrop.color }
                    : {}
                }
              >
                <Stage
                  image={canvas}
                  scale={scale}
                  zoom={zoomed}
                  view={view}
                  surface={
                    shownMargin > 0
                      ? imageSurface(shownMargin * zoomed, drawing.backdrop.shadow)
                      : {}
                  }
                  shapes={drawing.shapes}
                  tool={tool}
                  selectedId={selectedId}
                  crop={crop === null ? null : { rect: crop.rect, ratio: ratioOf(crop.ratioId) }}
                  editedText={editedText}
                  newShape={newShape}
                  onAdd={add}
                  onAddSelected={(shape) => {
                    add(shape);
                    setSelectedId(shape.id);
                  }}
                  onChange={replace}
                  onRemove={remove}
                  onSelect={setSelectedId}
                  onEditText={setEditedText}
                  onTextDone={endText}
                  onCrop={(rect) =>
                    setCrop((current) => (current === null ? null : { ...current, rect }))
                  }
                  onCropDone={endCrop}
                />
              </div>
            )}
          </main>
        </div>
      </div>
      <footer className="editor__footer">
        <IconButton
          icon={Undo2}
          label={i18n.t('imageEditor.undo')}
          disabled={history.past.length === 0 || crop !== null}
          onClick={() => travel('undo')}
        />
        <IconButton
          icon={Redo2}
          label={i18n.t('imageEditor.redo')}
          disabled={history.future.length === 0 || crop !== null}
          onClick={() => travel('redo')}
        />
        <div className="editor__status">
          {status === null && (
            <span className="editor__size">
              {exportedSize.width} × {exportedSize.height} px
            </span>
          )}
          <StatusText status={status} />
        </div>
        <IconButton
          icon={Minus}
          label={i18n.t('imageEditor.zoomOut')}
          onClick={() => changeZoom(nextZoom(zoomed, -1))}
        />
        <span className="editor__zoom">{Math.round(zoomed * 100)} %</span>
        <IconButton
          icon={Plus}
          label={i18n.t('imageEditor.zoomIn')}
          onClick={() => changeZoom(nextZoom(zoomed, 1))}
        />
        <button
          className={zoomClass(zoom === 'fit')}
          type="button"
          aria-pressed={zoom === 'fit'}
          onClick={() => changeZoom('fit')}
        >
          {i18n.t('imageEditor.fit')}
        </button>
        <button
          className={zoomClass(zoom === 1)}
          type="button"
          aria-label={i18n.t('imageEditor.realSize')}
          aria-pressed={zoom === 1}
          onClick={() => changeZoom(1)}
        >
          100 %
        </button>
      </footer>
    </div>
  );
}

interface IconButtonProps {
  icon: LucideIcon;
  label: string;
  disabled?: boolean;
  onClick: () => void;
}

function IconButton({ icon, label, disabled = false, onClick }: IconButtonProps) {
  return (
    <Tooltip label={label}>
      <button
        className={
          disabled
            ? 'button button--icon button--quiet button--unavailable'
            : 'button button--icon button--quiet'
        }
        type="button"
        aria-label={label}
        // Not disabled: the button would lose the focus after the last undo.
        aria-disabled={disabled}
        onClick={disabled ? undefined : onClick}
      >
        <Icon icon={icon} />
      </button>
    </Tooltip>
  );
}
