import { Fragment, useId } from 'react';
import { loaderStrokes, loaderViewBox } from '@/utils/logo';
import './loader.scss';

// Goes inside the live region that announces the wait: the animated logo itself is hidden.
export function Loader({ label }: { label: string }) {
  const id = useId();
  return (
    <span className="loader">
      <svg className="loader__logo" viewBox={loaderViewBox} aria-hidden="true" focusable="false">
        {loaderStrokes.map(({ name, shape, line, width, color }) => (
          <Fragment key={name}>
            <clipPath id={`${id}-${name}`}>
              <path d={shape} />
            </clipPath>
            <path className="loader__track" d={shape} />
            <g clipPath={`url(#${id}-${name})`}>
              <path
                className={`loader__stroke loader__stroke--${name}`}
                d={line}
                pathLength={1}
                stroke={color}
                strokeWidth={width}
              />
            </g>
          </Fragment>
        ))}
      </svg>
      <span className="loader__label">{label}</span>
    </span>
  );
}
