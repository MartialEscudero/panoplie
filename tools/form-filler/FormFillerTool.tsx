import { CircleCheck, TextCursorInput } from 'lucide-react';
import { useRef, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatusText } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { runInTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import {
  clearFields,
  collectEmptyFields,
  fillableSelector,
  fillFields,
  type PageForms,
} from './collect';
import { FormCard, type FormRow } from './FormCard';
import { pickPersona } from './personas';
import { planValues } from './values';
import './form-filler-tool.scss';

// A choice can show other fields, which are filled in turn.
const maxPasses = 3;

function newPersona() {
  return pickPersona(i18n.t('lang'), Math.random);
}

export function FormFillerTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectEmptyFields, [fillableSelector]);
  const [person, setPerson] = useState(newPersona);
  const [reread, setReread] = useState<PageForms | null>(null);
  const [written, setWritten] = useState<FormRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fillButton = useRef<HTMLButtonElement>(null);

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const { tabId } = scan;
  const page = reread ?? scan.data;

  function rowsFor({ fields, order }: PageForms, done: FormRow[]): FormRow[] {
    const known = new Set(done.map(({ id }) => id));
    const places = new Map(order.map((id, place) => [id, place]));
    return [
      ...done.filter(({ id }) => places.has(id)),
      ...planValues(fields, person, new Date(), i18n.t('lang')).filter(({ id }) => !known.has(id)),
    ].sort((a, b) => (places.get(a.id) ?? 0) - (places.get(b.id) ?? 0));
  }

  const rows = rowsFor(page, written);
  const writtenIds = new Set(written.map(({ id }) => id));
  const kept = page.kept.filter(({ id }) => !writtenIds.has(id));

  if (rows.length === 0) {
    return (
      <div className="form-filler">
        <PageScanStatus scan={scan} onRescan={onRescan} />
        {kept.length > 0 ? (
          <EmptyState icon={CircleCheck} text={i18n.t('formFiller.allFilled')} tone="pass" />
        ) : (
          <EmptyState icon={TextCursorInput} text={i18n.t('formFiller.none')} />
        )}
        <p className="form-filler__footnote">{i18n.t('formFiller.footnote')}</p>
      </div>
    );
  }

  const left = rows.filter(({ result }) => result === undefined).length;
  const listed = [...new Set(rows.map(({ form }) => form))];
  const rowsOf = (form: number | null) => rows.filter((row) => row.form === form);
  // Shown open: the search field of a header usually comes before the form to test.
  const longest = listed.reduce((best, form) =>
    rowsOf(form).length > rowsOf(best).length ? form : best,
  );

  // The page is read again first: it may have changed since the tool was opened.
  async function fill(concerns: (row: FormRow) => boolean): Promise<void> {
    let current = await runInTab(tabId, collectEmptyFields, [fillableSelector]);
    let done = written;
    for (let pass = 0; pass < maxPasses; pass += 1) {
      const planned = rowsFor(current, done).filter(
        (row) => row.result === undefined && concerns(row),
      );
      if (planned.length === 0) {
        break;
      }
      const results = await runInTab(tabId, fillFields, [
        planned.map(({ id, value }) => ({ id, value })),
      ]);
      const filled = planned.flatMap((row): FormRow[] => {
        const result = results.find(({ id }) => id === row.id);
        return result === undefined ? [] : [{ ...row, result }];
      });
      done = [...done, ...filled];
      setWritten(done);
      current = await runInTab(tabId, collectEmptyFields, [fillableSelector]);
    }
    setReread(current);
    const refused = done.filter(({ result }) => result?.accepted === false);
    if (refused.length > 0) {
      setMessage(i18n.t('formFiller.doneRefused', [namesOf(refused)]));
    } else {
      const complete = rowsFor(current, done).every(({ result }) => result !== undefined);
      setMessage(i18n.t(complete ? 'formFiller.done' : 'formFiller.partial'));
    }
  }

  function namesOf(concerned: FormRow[]): string {
    return concerned.map(({ label }) => label || i18n.t('formFiller.unnamed')).join(', ');
  }

  async function clear(): Promise<void> {
    const unsure = await runInTab(tabId, clearFields, [
      written.flatMap(({ id, result }) =>
        result === undefined ? [] : [{ id, value: result.value }],
      ),
    ]);
    const names = namesOf(written.filter(({ id }) => unsure.includes(id)));
    setWritten([]);
    setPerson(newPersona());
    setMessage(
      unsure.length > 0
        ? i18n.t('formFiller.clearedUnsure', [names])
        : i18n.t('formFiller.cleared'),
    );
    // The button that was used goes away with what it emptied.
    fillButton.current?.focus();
    setReread(await runInTab(tabId, collectEmptyFields, [fillableSelector]));
  }

  function run(action: () => Promise<void>): void {
    setError(null);
    setMessage(null);
    action().catch((reason: unknown) =>
      setError(i18n.t('formFiller.error', [errorMessage(reason)])),
    );
  }

  function nameOf(form: number | null): string {
    const index = page.forms.findIndex(({ id }) => id === form);
    return index === -1
      ? i18n.t('formFiller.outside')
      : page.forms[index]?.name || i18n.t('formFiller.formNumber', [String(index + 1)]);
  }

  return (
    <div className="form-filler">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <p className="form-filler__help">{i18n.t('formFiller.help')}</p>
      <div className="form-filler__actions">
        <button
          ref={fillButton}
          className={
            left > 0 ? 'button button--primary' : 'button button--primary button--unavailable'
          }
          type="button"
          // Not disabled: the button would lose the focus once the fields are filled.
          aria-disabled={left === 0}
          onClick={() => {
            if (left > 0) {
              run(() => fill(() => true));
            }
          }}
        >
          {i18n.t('formFiller.fillAll', [String(left)])}
        </button>
        {written.length > 0 && (
          <button className="button" type="button" onClick={() => run(clear)}>
            {i18n.t('formFiller.clear')}
          </button>
        )}
      </div>
      <StatusText status={message === null ? null : { isError: false, message }} />
      {error !== null && <ErrorText>{error}</ErrorText>}
      {listed.map((form) => (
        <FormCard
          key={form ?? 'outside'}
          name={nameOf(form)}
          rows={rowsOf(form)}
          kept={kept.filter((field) => field.form === form).length}
          defaultOpen={form === longest}
          onFill={listed.length > 1 ? () => run(() => fill((row) => row.form === form)) : null}
        />
      ))}
      <p className="form-filler__footnote">{i18n.t('formFiller.footnote')}</p>
    </div>
  );
}
