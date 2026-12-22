import { useEffect, useRef, useState } from 'react';
import { i18n } from '@/utils/i18n';
import { fontFamily, measureText, textWeight } from './draw';
import { fontSize, lineHeight, textLines, type Rect, type TextShape } from './shapes';

interface TextEditorProps {
  shape: TextShape;
  scale: number;
  zoom: number;
  view: Rect;
  onDone: (text: string, focusTaken: boolean) => void;
}

export function TextEditor({ shape, scale, zoom, view, onDone }: TextEditorProps) {
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(shape.text);
  const size = fontSize(shape.size, scale) * zoom;
  const lines = textLines(text);
  const width = Math.max(...lines.map((line) => measureText(line, size)));

  useEffect(() => fieldRef.current?.focus(), []);

  return (
    <textarea
      ref={fieldRef}
      className="editor-stage__field"
      aria-label={i18n.t('imageEditor.textLabel')}
      value={text}
      rows={lines.length}
      spellCheck={false}
      style={{
        left: (shape.at.x - view.x) * zoom,
        top: (shape.at.y - view.y) * zoom,
        width: width + size * 2,
        height: lines.length * size * lineHeight,
        color: shape.color,
        fontFamily,
        fontSize: size,
        fontWeight: textWeight,
        lineHeight,
      }}
      onChange={(event) => setText(event.target.value)}
      onBlur={(event) => {
        // Still active when the user only goes to another window: the text is not finished.
        if (document.activeElement !== event.currentTarget) {
          onDone(text, event.relatedTarget !== null);
        }
      }}
      onPointerDown={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) {
          event.preventDefault();
          event.currentTarget.blur();
        }
      }}
    />
  );
}
