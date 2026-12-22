import { BookOpen } from 'lucide-react';
import { useId, useState } from 'react';
import { i18n } from '@/utils/i18n';
import { Chevron } from './Chevron';
import { Icon } from './Icon';
import './issue-guides.scss';

export interface Guide {
  id: string;
  title: string;
  why: string;
  fix: string;
  code: string;
}

function GuideItem({ guide }: { guide: Guide }) {
  const [open, setOpen] = useState(false);
  return (
    <details className="issue-guides__item" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="issue-guides__summary">
        <Chevron open={open} />
        {guide.title}
      </summary>
      <div className="issue-guides__body">
        <h3 className="issue-guides__label">{i18n.t('guides.why')}</h3>
        <p className="issue-guides__text">{guide.why}</p>
        <h3 className="issue-guides__label">{i18n.t('guides.fix')}</h3>
        <p className="issue-guides__text">{guide.fix}</p>
        <h3 className="issue-guides__label">{i18n.t('guides.example')}</h3>
        {/* Code examples are written in English, whatever the interface language. */}
        <pre className="issue-guides__code" lang="en" translate="no">
          <code>{guide.code}</code>
        </pre>
      </div>
    </details>
  );
}

// Explains the issues found on the page: why they matter and how to fix them.
export function IssueGuides({ guides }: { guides: Guide[] }) {
  const titleId = useId();
  if (guides.length === 0) {
    return null;
  }
  return (
    <section className="issue-guides" aria-labelledby={titleId}>
      <h2 id={titleId} className="issue-guides__title">
        <Icon icon={BookOpen} small />
        {i18n.t('guides.title')}
      </h2>
      <div className="issue-guides__list">
        {guides.map((guide) => (
          <GuideItem key={guide.id} guide={guide} />
        ))}
      </div>
    </section>
  );
}
