import { ArrowUpDown, Pipette } from 'lucide-react';
import { useState } from 'react';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { Tooltip } from '@/components/Tooltip';
import { errorMessage } from '@/utils/error-message';
import { pickScreenColor } from '@/utils/eye-dropper';
import { StatusIcon } from '@/components/StatusIcon';
import { i18n } from '@/utils/i18n';
import { contrastRatio } from '@/utils/color';
import { blend, formatRatio, parseHex, requiredRatio, toHex } from './color';
import './comparator.scss';

interface ComparatorProps {
  initial: { foreground: string; background: string };
  canPick: boolean;
}

const criteria = [
  { id: 'aaNormal', ratio: requiredRatio(false, 'AA') },
  { id: 'aaLarge', ratio: requiredRatio(true, 'AA') },
  { id: 'aaaNormal', ratio: requiredRatio(false, 'AAA') },
  { id: 'aaaLarge', ratio: requiredRatio(true, 'AAA') },
  { id: 'ui', ratio: 3 },
] as const;

function ColorField({
  id,
  label,
  value,
  canPick,
  onChange,
  onPickError,
}: {
  id: string;
  label: string;
  value: string;
  canPick: boolean;
  onChange: (value: string) => void;
  onPickError: (message: string) => void;
}) {
  const parsed = parseHex(value);
  const valid = parsed !== null;
  const swatch = parsed ? toHex(parsed) : '#000000';

  function pick(): void {
    pickScreenColor().then(
      (hex) => {
        if (hex !== null) {
          onChange(hex);
        }
      },
      (error: unknown) =>
        onPickError(i18n.t('contrast.comparator.pickError', [errorMessage(error)])),
    );
  }

  return (
    <div className="comparator__field">
      <label className="comparator__label" htmlFor={id}>
        {label}
      </label>
      <div className="comparator__inputs">
        <input
          className="comparator__swatch"
          type="color"
          value={swatch}
          aria-label={i18n.t('contrast.comparator.swatch', [label])}
          onChange={(event) => onChange(event.target.value)}
        />
        <input
          id={id}
          className={valid ? 'comparator__hex' : 'comparator__hex comparator__hex--invalid'}
          type="text"
          spellCheck={false}
          value={value}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : `${id}-error`}
          onChange={(event) => onChange(event.target.value)}
        />
        {canPick && (
          <Tooltip label={i18n.t('contrast.comparator.pick', [label])}>
            <button
              className="button button--icon"
              type="button"
              aria-label={i18n.t('contrast.comparator.pick', [label])}
              onClick={pick}
            >
              <Icon icon={Pipette} small />
            </button>
          </Tooltip>
        )}
      </div>
      {!valid && (
        <p id={`${id}-error`} className="comparator__error">
          {i18n.t('contrast.comparator.invalid')}
        </p>
      )}
    </div>
  );
}

// Remounted with a new key to load other colors: typing here never re-renders the page audit.
export function Comparator({ initial, canPick }: ComparatorProps) {
  const [{ foreground, background }, setColors] = useState(initial);
  const [pickError, setPickError] = useState<string | null>(null);
  const onChange = (nextForeground: string, nextBackground: string) =>
    setColors({ foreground: nextForeground, background: nextBackground });
  const text = parseHex(foreground);
  const base = parseHex(background);
  const opaqueBase = base && base[3] < 1 ? blend(base, [255, 255, 255, 1]) : base;
  const shownText = text && opaqueBase ? blend(text, opaqueBase) : null;
  const ratio = shownText && opaqueBase ? contrastRatio(shownText, opaqueBase) : null;
  const locale = document.documentElement.lang;

  return (
    <section className="comparator" aria-labelledby="comparator-title">
      <h2 id="comparator-title" className="comparator__title">
        {i18n.t('contrast.comparator.title')}
      </h2>
      <div className="comparator__fields">
        <ColorField
          id="comparator-foreground"
          label={i18n.t('contrast.comparator.foreground')}
          value={foreground}
          canPick={canPick}
          onChange={(value) => onChange(value, background)}
          onPickError={setPickError}
        />
        <Tooltip label={i18n.t('contrast.comparator.swap')}>
          <button
            className="button button--icon button--small comparator__swap"
            type="button"
            aria-label={i18n.t('contrast.comparator.swap')}
            onClick={() => onChange(background, foreground)}
          >
            <Icon icon={ArrowUpDown} small />
          </button>
        </Tooltip>
        <ColorField
          id="comparator-background"
          label={i18n.t('contrast.comparator.background')}
          value={background}
          canPick={canPick}
          onChange={(value) => onChange(foreground, value)}
          onPickError={setPickError}
        />
      </div>
      {pickError && <ErrorText>{pickError}</ErrorText>}
      {ratio !== null && shownText && opaqueBase && (
        <>
          <div
            className="comparator__preview"
            style={{ color: toHex(shownText), backgroundColor: toHex(opaqueBase) }}
          >
            <span className="comparator__sample">{i18n.t('contrast.comparator.sampleNormal')}</span>
            <span className="comparator__sample comparator__sample--large">
              {i18n.t('contrast.comparator.sampleLarge')}
            </span>
          </div>
          <p className="comparator__ratio" role="status">
            {i18n.t('contrast.ratio', [formatRatio(ratio, locale)])}
          </p>
          <ul className="comparator__criteria">
            {criteria.map((criterion) => {
              const passes = ratio >= criterion.ratio;
              return (
                <li
                  key={criterion.id}
                  className={
                    passes
                      ? 'comparator__criterion'
                      : 'comparator__criterion comparator__criterion--fail'
                  }
                >
                  <StatusIcon status={passes ? 'pass' : 'fail'} />
                  <span className="comparator__criterion-name">
                    {i18n.t(`contrast.comparator.criteria.${criterion.id}`, [
                      formatRatio(criterion.ratio, locale),
                    ])}
                  </span>
                  <span className={passes ? 'visually-hidden' : 'comparator__result'}>
                    {i18n.t(passes ? 'contrast.comparator.pass' : 'contrast.comparator.fail')}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
