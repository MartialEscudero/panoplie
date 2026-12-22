import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { docLink, type DocId } from '@/utils/doc-links';
import { i18n } from '@/utils/i18n';
import { Chevron } from './Chevron';
import { Icon } from './Icon';
import './doc-links.scss';

export function DocLinks({ ids }: { ids: DocId[] }) {
  const [open, setOpen] = useState(false);
  const language = i18n.t('lang');
  const inEnglish = language !== 'en';
  return (
    <details className="doc-links" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="doc-links__summary">
        <Chevron open={open} />
        <h2 className="doc-links__title">{i18n.t('docs.title')}</h2>
      </summary>
      <ul className="doc-links__list">
        {ids.map((id) => {
          const link = docLink(id, language);
          return (
            <li key={id}>
              <a
                className="doc-links__link"
                href={link.url}
                hrefLang={link.english ? 'en' : language}
                target="_blank"
                rel="noreferrer"
              >
                <span className="doc-links__label">{i18n.t(`docs.links.${id}`)}</span>
                {link.english && inEnglish && (
                  <span className="doc-links__lang">
                    <span aria-hidden="true">EN</span>
                    <span className="visually-hidden"> {i18n.t('docs.inEnglish')}</span>
                  </span>
                )}
                <Icon icon={ExternalLink} small />
                <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </details>
  );
}
