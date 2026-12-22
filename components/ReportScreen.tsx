import { useState, type ReactNode } from 'react';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { openReport } from '@/utils/report';
import { reportSections, type ReportSection } from '@/utils/report-sections';
import { ErrorText } from './ErrorText';
import { Loader } from './Loader';
import { ScreenHeader } from './ScreenHeader';
import './report-screen.scss';
import { ToolTile } from './ToolTile';

interface ReportScreenProps {
  displaySwitch: ReactNode;
  focusOnMount: boolean;
  onBack: () => void;
}

export function ReportScreen({ displaySwitch, focusOnMount, onBack }: ReportScreenProps) {
  const [selected, setSelected] = useState<ReportSection[]>([...reportSections]);
  const [state, setState] = useState<
    { status: 'idle' } | { status: 'working' } | { status: 'error'; message: string }
  >({ status: 'idle' });

  function toggle(section: ReportSection, checked: boolean): void {
    setSelected(
      checked
        ? reportSections.filter((item) => item === section || selected.includes(item))
        : selected.filter((item) => item !== section),
    );
  }

  function generate(): void {
    setState({ status: 'working' });
    openReport(selected).then(
      () => setState({ status: 'idle' }),
      (error: unknown) => setState({ status: 'error', message: errorMessage(error) }),
    );
  }

  return (
    <>
      <ScreenHeader title={i18n.t('report.title')} focusOnMount={focusOnMount} onBack={onBack}>
        {displaySwitch}
      </ScreenHeader>
      <main className="report-screen">
        <p className="report-screen__intro">{i18n.t('report.intro')}</p>
        <fieldset className="report-screen__sections">
          <legend className="report-screen__legend">{i18n.t('report.sections')}</legend>
          {reportSections.map((section) => (
            <div key={section} className="report-screen__option">
              <input
                id={`report-${section}`}
                className="report-screen__checkbox"
                type="checkbox"
                aria-describedby={`report-${section}-description`}
                checked={selected.includes(section)}
                onChange={(event) => toggle(section, event.target.checked)}
              />
              <ToolTile toolId={section} />
              <span className="report-screen__text">
                <label className="report-screen__name" htmlFor={`report-${section}`}>
                  {i18n.t(`tools.${section}.name`)}
                </label>
                <span id={`report-${section}-description`} className="report-screen__description">
                  {i18n.t(`tools.${section}.description`)}
                </span>
              </span>
            </div>
          ))}
        </fieldset>
        <button
          className="button button--primary"
          type="button"
          disabled={selected.length === 0 || state.status === 'working'}
          onClick={generate}
        >
          {i18n.t('report.generate')}
        </button>
        <p className="report-screen__status" role="status">
          {selected.length === 0 ? (
            i18n.t('report.noSection')
          ) : state.status === 'working' ? (
            <Loader label={i18n.t('report.working')} />
          ) : (
            ''
          )}
        </p>
        {state.status === 'error' && (
          <ErrorText>{i18n.t('report.error', [state.message])}</ErrorText>
        )}
        <p className="report-screen__note">{i18n.t('report.note')}</p>
      </main>
    </>
  );
}
