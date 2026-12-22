import { useEffect, useId, useRef, useState } from 'react';
import { i18n } from '@/utils/i18n';
import { issueReportUrl } from '@/utils/support-links';
import { findTool, tools, type ToolId } from '@/utils/tools';
import { ExternalLink, LayoutGrid, MessageSquareWarning, Star } from 'lucide-react';
import { Icon } from './Icon';
import './tools-menu.scss';
import { Tooltip } from './Tooltip';

interface ToolsMenuProps {
  currentToolId: ToolId;
  favorites: ToolId[];
  onOpenTool: (id: ToolId) => void;
  onOpenHome: () => void;
}

export function ToolsMenu({ currentToolId, favorites, onOpenTool, onOpenHome }: ToolsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function closeOnOutsidePointer(event: PointerEvent): void {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent): void {
      if (event.key !== 'Escape') {
        return;
      }
      setIsOpen(false);
      if (rootRef.current?.contains(document.activeElement)) {
        buttonRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  function renderItem(id: ToolId) {
    return (
      <li key={id}>
        <button
          className={
            id === currentToolId ? 'tools-menu__item tools-menu__item--current' : 'tools-menu__item'
          }
          type="button"
          aria-current={id === currentToolId ? 'page' : undefined}
          onClick={() => {
            setIsOpen(false);
            onOpenTool(id);
          }}
        >
          <Icon icon={findTool(id).icon} small />
          {i18n.t(`tools.${id}.name`)}
        </button>
      </li>
    );
  }

  return (
    <div className="tools-menu" ref={rootRef}>
      <Tooltip label={i18n.t('nav.menu')}>
        <button
          ref={buttonRef}
          className={
            isOpen
              ? 'button button--icon button--quiet screen-header__button screen-header__button--active'
              : 'button button--icon button--quiet screen-header__button'
          }
          type="button"
          aria-label={i18n.t('nav.menu')}
          aria-expanded={isOpen}
          aria-controls={panelId}
          data-tour="menu"
          onClick={() => setIsOpen(!isOpen)}
        >
          <Icon icon={LayoutGrid} />
        </button>
      </Tooltip>
      <nav
        id={panelId}
        className="tools-menu__panel"
        aria-label={i18n.t('nav.menu')}
        hidden={!isOpen}
      >
        {favorites.length > 0 && (
          <>
            <h2 className="tools-menu__heading">
              <Icon icon={Star} small filled />
              {i18n.t('nav.favorites')}
            </h2>
            <ul className="tools-menu__list">{favorites.map(renderItem)}</ul>
            <hr className="tools-menu__separator" />
          </>
        )}
        <h2 className="tools-menu__heading">{i18n.t('nav.allTools')}</h2>
        <ul className="tools-menu__list">{tools.map((tool) => renderItem(tool.id))}</ul>
        <hr className="tools-menu__separator" />
        <button
          className="tools-menu__item tools-menu__item--secondary"
          type="button"
          onClick={() => {
            setIsOpen(false);
            onOpenHome();
          }}
        >
          {i18n.t('nav.manageFavorites')}
        </button>
        <a
          className="tools-menu__item tools-menu__item--secondary"
          href={issueReportUrl}
          target="_blank"
          rel="noreferrer"
          onClick={() => setIsOpen(false)}
        >
          <Icon icon={MessageSquareWarning} small />
          <span className="tools-menu__label">{i18n.t('support.report')}</span>
          <Icon icon={ExternalLink} small />
          <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
        </a>
      </nav>
    </div>
  );
}
