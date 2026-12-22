import { useState } from 'react';
import { ErrorText } from '@/components/ErrorText';
import { PageScanStatus } from '@/components/PageScanStatus';
import type { ToolViewProps } from '@/components/ToolScreen';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import {
  isSimulation,
  readSimulation,
  setSimulation,
  simulations,
  type Simulation,
} from './vision';
import './vision-simulator-tool.scss';

const options = ['none', ...simulations] as const;
type Option = (typeof options)[number];

export function VisionSimulatorTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(readSimulation, []);
  const [chosen, setChosen] = useState<Option | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const { tabId } = scan;
  const current: Option = chosen ?? (isSimulation(scan.data) ? scan.data : 'none');

  function choose(option: Option): void {
    const previous = current;
    setError(null);
    setChosen(option);
    const simulation: Simulation | null = option === 'none' ? null : option;
    setSimulation(tabId, simulation).catch((reason: unknown) => {
      setChosen(previous);
      setError(i18n.t('visionSimulator.error', [errorMessage(reason)]));
    });
  }

  return (
    <div className="vision-simulator">
      <fieldset className="vision-simulator__group">
        <legend className="vision-simulator__legend">{i18n.t('visionSimulator.legend')}</legend>
        {options.map((option) => (
          <label
            key={option}
            className={
              option === current
                ? 'vision-simulator__option vision-simulator__option--active'
                : 'vision-simulator__option'
            }
          >
            <input
              className="vision-simulator__input"
              type="radio"
              name="vision-simulation"
              value={option}
              checked={option === current}
              onChange={() => choose(option)}
            />
            <span className="vision-simulator__name">
              {i18n.t(`visionSimulator.options.${option}.name`)}
            </span>
            <span className="vision-simulator__hint">
              {i18n.t(`visionSimulator.options.${option}.hint`)}
            </span>
          </label>
        ))}
      </fieldset>
      {error !== null && <ErrorText>{error}</ErrorText>}
      <p className="vision-simulator__footnote">{i18n.t('visionSimulator.footnote')}</p>
    </div>
  );
}
