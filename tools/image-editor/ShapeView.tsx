import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { readableTextColor } from '@/utils/color';
import {
  blurBounds,
  context2d,
  drawBlur,
  drawLens,
  fontFamily,
  fullRect,
  textBaseline,
  textWeight,
} from './draw';
import {
  fontSize,
  pixelRect,
  highlightOpacity,
  lineHeight,
  shapePath,
  stepRadius,
  strokeWidth,
  textLines,
  type BlurShape,
  type LensShape,
  type Rect,
  type StyledShape,
} from './shapes';

interface ShapeViewProps {
  shape: StyledShape;
  scale: number;
}

// Drawn with the same path, sizes and fonts as the canvas of the exported image.
export function ShapeView({ shape, scale }: ShapeViewProps) {
  if (shape.kind === 'text') {
    const size = fontSize(shape.size, scale);
    return textLines(shape.text).map((line, index) => (
      <text
        key={index}
        className="editor-stage__text"
        x={shape.at.x}
        y={shape.at.y + (textBaseline + index * lineHeight) * size}
        fill={shape.color}
        fontFamily={fontFamily}
        fontSize={size}
        fontWeight={textWeight}
      >
        {line}
      </text>
    ));
  }
  if (shape.kind === 'step') {
    const radius = stepRadius(shape.size, scale);
    const ink = readableTextColor(shape.color);
    return (
      <>
        <circle
          cx={shape.at.x}
          cy={shape.at.y}
          r={radius}
          fill={shape.color}
          stroke={ink}
          strokeWidth={radius / 8}
        />
        <text
          className="editor-stage__text"
          x={shape.at.x}
          y={shape.at.y + radius * 0.39}
          fill={ink}
          fontFamily={fontFamily}
          fontSize={radius * 1.1}
          fontWeight={700}
          textAnchor="middle"
        >
          {shape.number}
        </text>
      </>
    );
  }
  return (
    <path
      d={shapePath(shape, scale)}
      fill="none"
      stroke={shape.color}
      strokeWidth={strokeWidth(shape, scale)}
      strokeOpacity={shape.kind === 'highlight' ? highlightOpacity : 1}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function placeInView(area: Rect, view: Rect): CSSProperties {
  return {
    left: `${((area.x - view.x) / view.width) * 100}%`,
    top: `${((area.y - view.y) / view.height) * 100}%`,
    width: `${(area.width / view.width) * 100}%`,
    height: `${(area.height / view.height) * 100}%`,
  };
}

interface BlurViewProps {
  shape: BlurShape;
  image: HTMLCanvasElement;
  scale: number;
  view: Rect;
}

export function BlurView({ shape, image, scale, view }: BlurViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { x, y, width, height } = blurBounds(shape, scale, fullRect(image));

  // Before the paint: a new size clears the canvas, and the image would show without its blur.
  useLayoutEffect(() => {
    if (canvasRef.current !== null) {
      const context = context2d(canvasRef.current);
      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
      drawBlur(context, image, shape, scale, { x, y });
    }
  }, [image, shape, scale, x, y]);

  return (
    <canvas
      ref={canvasRef}
      className="editor-stage__blur"
      width={width}
      height={height}
      style={placeInView({ x, y, width, height }, view)}
    />
  );
}

interface LensViewProps {
  shape: LensShape;
  blurs: BlurShape[];
  image: HTMLCanvasElement;
  scale: number;
  zoom: number;
  view: Rect;
}

// What is seen through the lens. Its ring is drawn with the other shapes.
export function LensView({ shape, blurs, image, scale, zoom, view }: LensViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { x, y, width, height } = pixelRect(shape.rect, view);
  // No more pixels than the screen shows: a lens as large as a long page would fill the memory.
  const ratio = Math.min(1, zoom * window.devicePixelRatio);

  useLayoutEffect(() => {
    if (canvasRef.current !== null) {
      const context = context2d(canvasRef.current);
      context.resetTransform();
      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
      context.scale(context.canvas.width / width, context.canvas.height / height);
      drawLens(context, image, blurs, shape, scale, { x, y }, view);
    }
  }, [image, shape, blurs, scale, ratio, view, x, y, width, height]);

  return (
    <canvas
      ref={canvasRef}
      className="editor-stage__lens"
      width={Math.ceil(width * ratio)}
      height={Math.ceil(height * ratio)}
      style={placeInView({ x, y, width, height }, view)}
    />
  );
}
