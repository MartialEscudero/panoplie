import { useEffect, useRef, useState, type ReactNode } from 'react';
import { i18n } from '@/utils/i18n';
import {
  matchesQuery,
  toolGroups,
  tools,
  type Tool,
  type ToolGroup,
  type ToolId,
} from '@/utils/tools';
import { CircleQuestionMark, FileText, Search, Settings, Star } from 'lucide-react';
import { errorMessage } from '@/utils/error-message';
import { ErrorText } from './ErrorText';
import { FavoritesEditor, favoriteButtonId } from './FavoritesEditor';
import { FilterTabs } from './FilterTabs';
import { Icon } from './Icon';
import { ScreenHeader } from './ScreenHeader';
import { SupportCard } from './SupportCard';
import { PageEffectsBanner } from './PageEffectsBanner';
import './home-screen.scss';
import { ToolTile } from './ToolTile';
import { Tooltip } from './Tooltip';

// Where to come back on the home screen: its scroll position and the button that opened the tool.
export interface HomePosition {
  scrollY: number;
  buttonId: string | null;
}

export function toolButtonId(id: ToolId): string {
  return `home-tool-${id}`;
}

export const profilesButtonId = 'home-profiles';

interface HomeScreenProps {
  displaySwitch: ReactNode;
  favorites: ToolId[];
  favoritesError: unknown;
  focusOnMount: boolean;
  position: HomePosition;
  group: ToolGroup;
  showSupportCard: boolean;
  onGroupChange: (group: ToolGroup) => void;
  onToggleFavorite: (id: ToolId) => void;
  onOrderFavorites: (ids: ToolId[], moved: ToolId) => Promise<void>;
  onOpenTool: (id: ToolId, buttonId?: string) => void;
  onOpenSettings: () => void;
  onOpenReport: () => void;
  onOpenProfiles: () => void;
  onStartTour: () => void;
}

export function HomeScreen({
  displaySwitch,
  favorites,
  favoritesError,
  focusOnMount,
  position,
  group,
  showSupportCard,
  onGroupChange,
  onToggleFavorite,
  onOrderFavorites,
  onOpenTool,
  onOpenSettings,
  onOpenReport,
  onOpenProfiles,
  onStartTour,
}: HomeScreenProps) {
  const [query, setQuery] = useState('');
  const [editingFavorites, setEditingFavorites] = useState(false);
  const removedFavorite = useRef<{ id: ToolId; index: number } | null>(null);

  // Runs after the effect of the header, which focuses the title when no tool button is found.
  useEffect(() => {
    if (!focusOnMount) {
      return;
    }
    window.scrollTo(0, position.scrollY);
    if (position.buttonId !== null) {
      document.getElementById(position.buttonId)?.focus();
    }
  }, [focusOnMount, position]);

  // The removed button takes the focus away with it: the next favorite gets it, or the heading.
  useEffect(() => {
    const removed = removedFavorite.current;
    if (removed === null || favorites.includes(removed.id)) {
      return;
    }
    removedFavorite.current = null;
    const next = favorites.at(Math.min(removed.index, favorites.length - 1));
    document
      .getElementById(next === undefined ? 'home-quick-access' : favoriteButtonId(next))
      ?.focus();
  }, [favorites]);

  function removeFavorite(id: ToolId, index: number): void {
    removedFavorite.current = { id, index };
    if (favorites.length === 1) {
      setEditingFavorites(false);
    }
    onToggleFavorite(id);
  }

  // A search looks through every group, whatever the open tab.
  const searching = query.trim() !== '';
  const visibleTools = tools.filter((tool) =>
    searching
      ? matchesQuery(
          [i18n.t(`tools.${tool.id}.name`), i18n.t(`tools.${tool.id}.description`)],
          query,
        )
      : tool.group === group,
  );

  // A tool found by a search is in the open tab when coming back, so that it gets the focus.
  function openFromList(tool: Tool): void {
    onGroupChange(tool.group);
    onOpenTool(tool.id, toolButtonId(tool.id));
  }

  return (
    <>
      <ScreenHeader title={i18n.t('extName')} focusOnMount={focusOnMount}>
        <Tooltip label={i18n.t('report.title')}>
          <button
            className="button button--icon button--quiet screen-header__button"
            type="button"
            aria-label={i18n.t('report.title')}
            data-tour="report"
            onClick={onOpenReport}
          >
            <Icon icon={FileText} />
          </button>
        </Tooltip>
        <Tooltip label={i18n.t('tour.open')}>
          <button
            className="button button--icon button--quiet screen-header__button"
            type="button"
            aria-label={i18n.t('tour.open')}
            data-tour="end"
            onClick={onStartTour}
          >
            <Icon icon={CircleQuestionMark} />
          </button>
        </Tooltip>
        <Tooltip label={i18n.t('settings.title')}>
          <button
            className="button button--icon button--quiet screen-header__button"
            type="button"
            aria-label={i18n.t('settings.title')}
            data-tour="settings"
            onClick={onOpenSettings}
          >
            <Icon icon={Settings} />
          </button>
        </Tooltip>
        {displaySwitch}
      </ScreenHeader>
      <main className="home-screen">
        <PageEffectsBanner onOpenTool={onOpenTool} />
        <div className="search" data-tour="search">
          <label className="visually-hidden" htmlFor="home-search">
            {i18n.t('home.search')}
          </label>
          <input
            id="home-search"
            className="search__input"
            type="search"
            placeholder={i18n.t('home.search')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <span className="search__icon">
            <Icon icon={Search} small />
          </span>
        </div>

        {!searching && (
          <section className="home-screen__section" aria-labelledby="home-quick-access">
            <div className="home-screen__heading-row">
              <h2 id="home-quick-access" className="home-screen__heading" tabIndex={-1}>
                {i18n.t('nav.favorites')}
              </h2>
              <button
                id={profilesButtonId}
                className="button button--small button--quiet home-screen__profiles"
                type="button"
                onClick={onOpenProfiles}
              >
                {i18n.t('welcome.open')}
              </button>
              {favorites.length > 0 && (
                <button
                  className="button button--small"
                  type="button"
                  aria-label={i18n.t(
                    editingFavorites ? 'favorites.editDone' : 'favorites.editLabel',
                  )}
                  onClick={() => setEditingFavorites(!editingFavorites)}
                >
                  {i18n.t(editingFavorites ? 'favorites.editDone' : 'favorites.edit')}
                </button>
              )}
            </div>
            {favoritesError ? (
              <ErrorText>{i18n.t('favorites.loadError', [errorMessage(favoritesError)])}</ErrorText>
            ) : editingFavorites && favorites.length > 0 ? (
              <FavoritesEditor
                favorites={favorites}
                onOrder={onOrderFavorites}
                onRemove={removeFavorite}
              />
            ) : favorites.length > 0 ? (
              <ul className="quick-access">
                {favorites.map((id) => (
                  <li key={id} className="quick-access__item">
                    <button
                      id={favoriteButtonId(id)}
                      className="quick-access__button"
                      type="button"
                      onClick={() => onOpenTool(id, favoriteButtonId(id))}
                    >
                      <ToolTile toolId={id} size="large" />
                      {i18n.t(`tools.${id}.short`)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="home-screen__empty">{i18n.t('home.quickAccessEmpty')}</p>
            )}
          </section>
        )}

        <section className="home-screen__section" aria-labelledby="home-all-tools">
          <h2 id="home-all-tools" className="home-screen__heading">
            {i18n.t('nav.allTools')}
            <span className="home-screen__count">
              {searching ? visibleTools.length : tools.length}
            </span>
          </h2>
          {!searching && (
            <FilterTabs
              name="home-group"
              legend={i18n.t('home.groupsLabel')}
              options={toolGroups.map((id) => ({ id, label: i18n.t(`home.groups.${id}`) }))}
              value={group}
              onChange={onGroupChange}
            />
          )}
          {visibleTools.length > 0 && (
            <ul className="tool-list">
              {visibleTools.map((tool) => {
                const isFavorite = favorites.includes(tool.id);
                return (
                  <li key={tool.id} className="tool-list__item">
                    <button
                      id={toolButtonId(tool.id)}
                      className="tool-list__open"
                      type="button"
                      onClick={() => openFromList(tool)}
                    >
                      <ToolTile toolId={tool.id} />
                      <span className="tool-list__text">
                        <span className="tool-list__name">{i18n.t(`tools.${tool.id}.name`)}</span>
                        <span className="tool-list__description">
                          {i18n.t(`tools.${tool.id}.description`)}
                        </span>
                      </span>
                    </button>
                    <Tooltip label={i18n.t('favorites.toggle', [i18n.t(`tools.${tool.id}.name`)])}>
                      <button
                        className={
                          isFavorite
                            ? 'button button--icon button--quiet tool-list__favorite--active'
                            : 'button button--icon button--quiet'
                        }
                        type="button"
                        aria-pressed={isFavorite}
                        data-tour="favorite"
                        aria-label={i18n.t('favorites.toggle', [i18n.t(`tools.${tool.id}.name`)])}
                        onClick={() => onToggleFavorite(tool.id)}
                      >
                        <Icon icon={Star} filled={isFavorite} />
                      </button>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <p className="home-screen__empty" role="status">
          {visibleTools.length === 0 ? i18n.t('home.noResults', [query.trim()]) : ''}
        </p>

        {showSupportCard && <SupportCard />}
      </main>
    </>
  );
}
