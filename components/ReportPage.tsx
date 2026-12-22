import {
  ArrowUp,
  CalendarDays,
  ClipboardCopy,
  Download,
  FileDown,
  Globe,
  Printer,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { browser } from 'wxt/browser';
import { headingTree, type HeadingNode } from '@/tools/heading-map/analyze';
import { headingName, issueText, pageIssueText } from '@/tools/heading-map/texts';
import { findingText as seoFindingText, otherFindings, seoValue } from '@/tools/seo/texts';
import { ShareCards } from '@/tools/share-preview/ShareCards';
import { downloadBlob, downloadFile } from '@/utils/download';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import type { Report, ReportRead } from '@/utils/report';
import { auditSections, lineText, type AuditLine, type AuditSection } from '@/utils/report-audits';
import { reportMarkdown } from '@/utils/report-markdown';
import {
  countStatuses,
  priorityParts,
  problemsFirst,
  reportParts,
  shareLines,
  statuses,
  type Counts,
  type ReportPart,
  type Status,
} from '@/utils/report-parts';
import { reportSections, type ReportSection } from '@/utils/report-sections';
import { formatDate, imageRows } from '@/utils/report-texts';
import { websiteUrl } from '@/utils/support-links';
import { findTool, toolGroups } from '@/utils/tools';
import { Chevron } from './Chevron';
import { FullLogo, Icon, Logo } from './Icon';
import { Loader } from './Loader';
import { PageValue } from './PageValue';
import { StatCounters } from './StatCounters';
import { StatusIcon } from './StatusIcon';
import { ToolTile } from './ToolTile';
import './report-page.scss';
import './screen-header.scss';

function sectionId(id: ReportSection): string {
  return `report-${id}`;
}

function toolName(id: ReportSection): string {
  return i18n.t(`tools.${id}.name`);
}

function PartContent({ id, report }: { id: ReportSection; report: Report }) {
  const { seo, jsonLd, sharePreview, headingMap } = report;
  if (id === 'seo' && seo) {
    return <SeoContent seo={seo} />;
  }
  if (id === 'jsonLd' && jsonLd) {
    return <JsonLdContent blocks={jsonLd} />;
  }
  if (id === 'sharePreview' && sharePreview) {
    return <ShareContent share={sharePreview} locale={report.locale} />;
  }
  if (id === 'headingMap' && headingMap) {
    return <HeadingContent report={headingMap} />;
  }
  const section = auditSections(report).find((candidate) => candidate.id === id);
  return section && <AuditContent section={section} />;
}

// Closed parts would be missing on paper: they open for the time of the print.
function Fold({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    const start = () => flushSync(() => setPrinting(true));
    const end = () => setPrinting(false);
    window.addEventListener('beforeprint', start);
    window.addEventListener('afterprint', end);
    return () => {
      window.removeEventListener('beforeprint', start);
      window.removeEventListener('afterprint', end);
    };
  }, []);

  return (
    <details
      className="report-fold"
      open={open || printing}
      onToggle={(event) => {
        // The browser opens it too, when a search in the page finds a text inside.
        if (!printing) {
          setOpen(event.currentTarget.open);
        }
      }}
    >
      <summary
        className="report-fold__summary"
        onClick={(event) => {
          event.preventDefault();
          setOpen(!open);
        }}
      >
        <Chevron open={open || printing} />
        {title}
      </summary>
      <div className="report-fold__content">{children}</div>
    </details>
  );
}

function Count({ status, value }: { status: Status; value: number }) {
  return (
    <span className="report-count">
      <StatusIcon status={status} />
      <span aria-hidden="true">{value}</span>
      <span className="visually-hidden">{i18n.t(`report.counts.${status}`, [String(value)])}</span>
    </span>
  );
}

// What is fine is only worth a mark when there is nothing to fix.
function PartCounts({ counts }: { counts: Counts }) {
  const toFix = statuses.filter((status) => status !== 'pass' && counts[status] > 0);
  if (toFix.length > 0) {
    return toFix.map((status) => <Count key={status} status={status} value={counts[status]} />);
  }
  return counts.pass > 0 ? <Count status="pass" value={counts.pass} /> : null;
}

// The last section whose top went past the upper part of the window.
function useCurrentSection(parts: ReportPart[]): ReportSection | null {
  const [current, setCurrent] = useState<ReportSection | null>(null);
  const ids = parts.map((part) => part.id).join(' ');

  useEffect(() => {
    const update = () => {
      // At the end of the page, the last sections can no longer reach the upper part of the window.
      const atEnd =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const limit = atEnd ? window.innerHeight : window.innerHeight / 4;
      const passed = reportSections.filter((id) => {
        const section = document.getElementById(sectionId(id));
        return section !== null && section.getBoundingClientRect().top < limit;
      });
      const chosen = passed.find((id) => atEnd && window.location.hash === `#${sectionId(id)}`);
      const chosenIsShown =
        chosen !== undefined &&
        (document.getElementById(sectionId(chosen))?.getBoundingClientRect().top ?? -1) >= 0;
      setCurrent((chosenIsShown ? chosen : passed.at(-1)) ?? null);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('hashchange', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('hashchange', update);
    };
  }, [ids]);

  return current;
}

function Contents({ parts }: { parts: ReportPart[] }) {
  const current = useCurrentSection(parts);
  return (
    <nav className="report-nav" aria-label={i18n.t('report.contents')}>
      {toolGroups.map((group) => {
        const entries = parts.filter((part) => findTool(part.id).group === group);
        return (
          entries.length > 0 && (
            <div key={group} className="report-nav__group">
              <p id={`report-group-${group}`} className="report-nav__title">
                {i18n.t(`home.groups.${group}`)}
              </p>
              <ul className="report-nav__list" aria-labelledby={`report-group-${group}`}>
                {entries.map((part) => (
                  <li key={part.id}>
                    <a
                      className={
                        part.id === current
                          ? 'report-nav__link report-nav__link--current'
                          : 'report-nav__link'
                      }
                      href={`#${sectionId(part.id)}`}
                      aria-current={part.id === current ? 'true' : undefined}
                    >
                      <span className="report-nav__name">{toolName(part.id)}</span>
                      <PartCounts counts={part.counts} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )
        );
      })}
    </nav>
  );
}

function Summary({ parts }: { parts: ReportPart[] }) {
  const totals = countStatuses(parts.flatMap((part) => part.lines));
  const priorities = priorityParts(parts);
  return (
    <section className="report-page__summary" aria-labelledby="report-priorities">
      <StatCounters
        counters={statuses.map((status) => ({
          id: status,
          label: i18n.t(`report.totals.${status}`),
          value: totals[status],
          tone: status,
        }))}
      />
      <h2 id="report-priorities" className="report-page__summary-title">
        {i18n.t('report.priorities')}
      </h2>
      {priorities.length === 0 ? (
        <p className="report-page__none">
          <StatusIcon status="pass" />
          {i18n.t('report.noProblem')}
        </p>
      ) : (
        <ul className="report-priorities">
          {priorities.map((part) => {
            const first = part.lines.find((line) => line.status === 'fail');
            return (
              <li key={part.id} className="report-priorities__item">
                <a className="report-priorities__link" href={`#${sectionId(part.id)}`}>
                  <ToolTile toolId={part.id} />
                  <span className="report-priorities__text">
                    <span className="report-priorities__name">{toolName(part.id)}</span>
                    {first && <span className="report-priorities__problem">{lineText(first)}</span>}
                  </span>
                  <Count status="fail" value={part.counts.fail} />
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Part({ part, report }: { part: ReportPart; report: Report }) {
  return (
    <section
      id={sectionId(part.id)}
      className="report-part"
      aria-labelledby={`${sectionId(part.id)}-title`}
      tabIndex={-1}
    >
      <div className="report-part__header">
        <ToolTile toolId={part.id} size="medium" />
        <h2 id={`${sectionId(part.id)}-title`} className="report-part__title">
          {toolName(part.id)}
        </h2>
        <PartCounts counts={part.counts} />
      </div>
      <PartContent id={part.id} report={report} />
    </section>
  );
}

function Block({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="report-block">
      {title !== undefined && <h3 className="report-block__title">{title}</h3>}
      {children}
    </div>
  );
}

function Lines({ lines }: { lines: AuditLine[] }) {
  return (
    <ul className="report-lines">
      {lines.map((line, index) => (
        <li key={index} className="report-lines__item">
          <StatusIcon status={line.status ?? 'neutral'} />
          <span className="report-lines__text">
            {line.status !== null && (
              <span className="visually-hidden">{i18n.t(`seo.status.${line.status}`)} : </span>
            )}
            {line.label !== undefined && <span className="report-lines__label">{line.label}</span>}
            <span className={line.label === undefined ? undefined : 'report-lines__detail'}>
              {line.text}
            </span>
          </span>
          {line.colors && (
            <span
              className="report-lines__sample"
              style={{ color: line.colors.foreground, background: line.colors.background }}
              aria-hidden="true"
            >
              Aa
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Facts({ rows }: { rows: [string, string][] }) {
  return (
    <dl className="report-facts">
      {rows.map(([label, value], index) => (
        <div key={index} className="report-facts__row">
          <dt className="report-facts__label">{label}</dt>
          <dd className="report-facts__value">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

const shownPasses = 5;

// Problems come first, and a long list of what is fine folds so that it does not bury them.
function Findings({ lines }: { lines: AuditLine[] }) {
  const sorted = problemsFirst(lines);
  const passes = sorted.filter((line) => line.status === 'pass');
  const others = sorted.filter((line) => line.status !== 'pass');
  if (passes.length <= shownPasses) {
    return <Lines lines={sorted} />;
  }
  return (
    <>
      {others.length > 0 && <Lines lines={others} />}
      <Fold title={i18n.t('report.counts.pass', [String(passes.length)])}>
        <Lines lines={passes} />
      </Fold>
    </>
  );
}

function Table({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: [string, string];
  rows: string[][];
}) {
  return (
    <table className="report-table">
      <caption className="visually-hidden">{caption}</caption>
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col" className="report-table__cell report-table__cell--head">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(([key, value], index) => (
          <tr key={`${key}-${index}`}>
            <th scope="row" className="report-table__cell report-table__cell--key">
              {key}
            </th>
            <td className="report-table__cell">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function SeoContent({ seo }: { seo: NonNullable<Report['seo']> }) {
  return (
    <div className="report-checks">
      {seo.checks.map((check) => {
        const value = seoValue(check, seo.raw);
        const hasLinks = check.id === 'hreflang' && seo.raw.hreflangs.length > 0;
        const comments = otherFindings(check).map(seoFindingText);
        return (
          <div key={check.id} className="report-checks__item">
            <div className="report-checks__header">
              <h3 className="report-checks__name">{i18n.t(`seo.checks.${check.id}`)}</h3>
              <span className="report-checks__status">
                <StatusIcon status={check.status} />
                {i18n.t(`seo.status.${check.status}`)}
              </span>
            </div>
            <div className="report-checks__content">
              {value && <PageValue>{value}</PageValue>}
              {hasLinks && (
                <Table
                  caption={i18n.t('seo.hreflangCaption')}
                  headers={[i18n.t('seo.hreflangLang'), i18n.t('seo.hreflangUrl')]}
                  rows={seo.raw.hreflangs.map((link) => [link.lang, link.href])}
                />
              )}
              {value === null && !hasLinks ? (
                <PageValue absent>{comments.join('\n')}</PageValue>
              ) : (
                comments.map((comment) => (
                  <p key={comment} className="report-checks__comment">
                    {comment}
                  </p>
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function OutlineBranch({ node }: { node: HeadingNode }) {
  const { heading, children } = node;
  return (
    <li className="report-outline__item">
      <span className="report-outline__row">
        <span className="report-outline__level">h{heading.level}</span>
        <span className="report-outline__text">
          <span
            className={
              heading.text === ''
                ? 'report-outline__name report-outline__name--empty'
                : 'report-outline__name'
            }
          >
            {headingName(heading)}
          </span>
          {heading.issues.map((issue) => (
            <span key={issue.kind} className="report-outline__issue">
              <StatusIcon status="warn" />
              {issueText(issue)}
            </span>
          ))}
        </span>
      </span>
      {children.length > 0 && (
        <ol className="report-outline__children">
          {children.map((child) => (
            <OutlineBranch key={child.heading.domIndex} node={child} />
          ))}
        </ol>
      )}
    </li>
  );
}

function HeadingContent({ report }: { report: NonNullable<Report['headingMap']> }) {
  return (
    <>
      {report.pageIssues.length > 0 && (
        <Lines
          lines={report.pageIssues.map((issue) => ({ status: 'warn', text: pageIssueText(issue) }))}
        />
      )}
      {report.headings.length === 0 ? (
        <p className="report-page__empty">{i18n.t('headingMap.none')}</p>
      ) : (
        <ol className="report-outline" aria-label={i18n.t('headingMap.listLabel')}>
          {headingTree(report.headings).map((node) => (
            <OutlineBranch key={node.heading.domIndex} node={node} />
          ))}
        </ol>
      )}
    </>
  );
}

function JsonLdContent({ blocks }: { blocks: NonNullable<Report['jsonLd']> }) {
  if (blocks.length === 0) {
    return <p className="report-page__empty">{i18n.t('jsonLd.none')}</p>;
  }
  return blocks.map((block, index) => (
    <Block key={index} title={i18n.t('jsonLd.block', [String(index + 1)])}>
      {block.error !== null ? (
        <Lines lines={[{ status: 'fail', text: i18n.t('jsonLd.invalid', [block.error]) }]} />
      ) : (
        block.types.length > 0 && <PageValue>{block.types.join(', ')}</PageValue>
      )}
      <Fold title={i18n.t('report.code')}>
        <pre className="report-code">
          <code lang="en">{block.text}</code>
        </pre>
      </Fold>
    </Block>
  ));
}

function ShareContent({
  share,
  locale,
}: {
  share: NonNullable<Report['sharePreview']>;
  locale: string;
}) {
  const rows = imageRows(share, locale);
  return (
    <>
      <Block title={i18n.t('sharePreview.checks')}>
        <Findings lines={shareLines(share)} />
      </Block>
      <Fold title={i18n.t('report.previews')}>
        <div className="report-page__cards">
          <ShareCards
            preview={share.preview}
            image={share.image}
            lang={share.raw.lang}
            themeColor={share.raw.themeColor}
          />
        </div>
      </Fold>
      <Block title={i18n.t('sharePreview.image.title')}>
        {rows.length === 0 ? (
          <p className="report-page__empty">{i18n.t('sharePreview.image.none')}</p>
        ) : (
          <Facts rows={rows} />
        )}
      </Block>
      {share.raw.tags.length === 0 ? (
        <p className="report-page__empty">{i18n.t('sharePreview.tags.none')}</p>
      ) : (
        <Fold title={i18n.t('sharePreview.tags.title')}>
          <Table
            caption={i18n.t('sharePreview.tags.caption')}
            headers={[i18n.t('sharePreview.tags.key'), i18n.t('sharePreview.tags.value')]}
            rows={share.raw.tags.map((tag) => [tag.key, tag.value])}
          />
        </Fold>
      )}
    </>
  );
}

function AuditLines({ lines }: { lines: AuditLine[] }) {
  const facts = lines.flatMap((line): [string, string][] =>
    line.status === null && line.label !== undefined ? [[line.label, line.text]] : [],
  );
  const notes = lines.filter((line) => line.status === null && line.label === undefined);
  const findings = lines.filter((line) => line.status !== null);
  return (
    <>
      {findings.length > 0 && <Findings lines={findings} />}
      {facts.length > 0 && <Facts rows={facts} />}
      {notes.map((note) => (
        <p key={note.text} className="report-page__empty">
          {note.text}
        </p>
      ))}
    </>
  );
}

function AuditContent({ section }: { section: AuditSection }) {
  const [single, ...others] = section.blocks;
  // The title of a lone block is only a count: it is no heading.
  if (single && others.length === 0) {
    return (
      <>
        {single.title && <p className="report-page__empty">{single.title}</p>}
        <AuditLines lines={single.lines} />
      </>
    );
  }
  return section.blocks.map((block, index) => (
    <Block key={index} title={block.title ?? undefined}>
      <AuditLines lines={block.lines} />
    </Block>
  ));
}

function fileName(report: Report, extension: 'md' | 'pdf'): string {
  const host = URL.canParse(report.url) ? new URL(report.url).hostname || 'page' : 'page';
  return `panoplie-${host}-${report.createdAt.slice(0, 10)}.${extension}`;
}

const backToTopOffset = 600;

// Shown once the header is far out of view: at the top of the report it would only add noise.
function BackToTop() {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > backToTopOffset);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);

  if (!shown) {
    return null;
  }
  return (
    <a className="button report-page__top" href="#report-top">
      <Icon icon={ArrowUp} small />
      {i18n.t('report.backToTop')}
    </a>
  );
}

export function ReportPage({ report: reportRead }: { report: ReportRead }) {
  const [state, setState] = useState<
    | { status: 'loading' }
    | { status: 'error'; message: string }
    | { status: 'ready'; report: Report }
  >({ status: 'loading' });
  const [actionStatus, setActionStatus] = useState<{ isError: boolean; message: string } | null>(
    null,
  );

  const [creatingPdf, setCreatingPdf] = useState(false);

  useEffect(() => {
    void reportRead.then((result) => {
      if ('error' in result) {
        document.title = i18n.t('report.pageTitle');
        setState({ status: 'error', message: errorMessage(result.error) });
        return;
      }
      document.title = i18n.t('report.documentTitle', [result.report.title || result.report.url]);
      setState({ status: 'ready', report: result.report });
    });
  }, [reportRead]);

  if (state.status !== 'ready') {
    return (
      <main className="report-page report-page--message">
        {state.status === 'loading' ? (
          <p role="status">
            <Loader label={i18n.t('report.loading')} />
          </p>
        ) : (
          <p className="report-page__error" role="alert">
            {i18n.t('report.loadError', [state.message])}
          </p>
        )}
      </main>
    );
  }

  const { report } = state;
  const parts = reportParts(report);

  // Loaded on the click: the PDF library is as heavy as the rest of the extension.
  async function downloadPdf(): Promise<void> {
    setCreatingPdf(true);
    setActionStatus({ isError: false, message: i18n.t('report.pdfWorking') });
    try {
      const { reportPdf } = await import('./report-pdf');
      const { blob, missing } = await reportPdf(report);
      const name = fileName(report, 'pdf');
      downloadBlob(blob, name);
      const message = i18n.t('report.downloaded', [name]);
      setActionStatus({
        isError: false,
        message:
          missing.length > 0
            ? `${message} ${i18n.t('report.pdfMissing', [missing.slice(0, 10).join(' ')])}`
            : message,
      });
    } catch (error: unknown) {
      setActionStatus({ isError: true, message: i18n.t('report.pdfError', [errorMessage(error)]) });
    } finally {
      setCreatingPdf(false);
    }
  }

  function copy(): void {
    navigator.clipboard.writeText(reportMarkdown(report)).then(
      () => setActionStatus({ isError: false, message: i18n.t('report.copied') }),
      (error: unknown) =>
        setActionStatus({
          isError: true,
          message: i18n.t('report.copyError', [errorMessage(error)]),
        }),
    );
  }

  function download(): void {
    const name = fileName(report, 'md');
    downloadFile(reportMarkdown(report), 'text/markdown;charset=utf-8', name);
    setActionStatus({ isError: false, message: i18n.t('report.downloaded', [name]) });
  }

  return (
    <div className="report-page">
      <a className="report-page__skip" href="#report-main">
        {i18n.t('report.skip')}
      </a>
      <header id="report-top" className="report-hero" tabIndex={-1}>
        <p className="report-hero__brand">
          <FullLogo />
          {i18n.t('report.title')}
        </p>
        <h1 className="report-hero__title">{report.title || i18n.t('report.untitled')}</h1>
        <div className="report-hero__details">
          <p className="report-hero__detail">
            <Icon icon={Globe} small />
            {report.url}
          </p>
          <p className="report-hero__detail">
            <Icon icon={CalendarDays} small />
            {formatDate(report)}
          </p>
        </div>
        <div className="report-hero__actions">
          {/* Not disabled during the work: the button would lose the focus. */}
          <button
            className={creatingPdf ? 'button button--unavailable' : 'button'}
            type="button"
            aria-disabled={creatingPdf}
            onClick={creatingPdf ? undefined : () => void downloadPdf()}
          >
            <Icon icon={FileDown} small />
            {i18n.t('report.pdf')}
          </button>
          <button className="button" type="button" onClick={() => window.print()}>
            <Icon icon={Printer} small />
            {i18n.t('report.print')}
          </button>
          <button className="button" type="button" onClick={copy}>
            <Icon icon={ClipboardCopy} small />
            {i18n.t('report.copy')}
          </button>
          <button className="button" type="button" onClick={download}>
            <Icon icon={Download} small />
            {i18n.t('report.download')}
          </button>
        </div>
        <p
          className={
            actionStatus?.isError
              ? 'report-page__status report-page__status--error'
              : 'report-page__status'
          }
          role="status"
        >
          {actionStatus?.message}
        </p>
      </header>
      <div className="report-page__columns">
        <Contents parts={parts} />
        <main id="report-main" className="report-page__main" tabIndex={-1}>
          <Summary parts={parts} />
          {parts.map((part) => (
            <Part key={part.id} part={part} report={report} />
          ))}
        </main>
      </div>
      <footer className="report-page__footer">
        <Logo />
        <p className="report-page__credit">
          <a className="report-page__link" href={websiteUrl} target="_blank" rel="noreferrer">
            {i18n.t('report.footer', [browser.runtime.getManifest().version])}
            <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
          </a>
        </p>
      </footer>
      <BackToTop />
    </div>
  );
}
