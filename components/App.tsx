import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { i18n } from '@/utils/i18n';
import { openCaptureMenu } from 'shotbrush-core/capture/messages';
import { i18n as captureI18n } from 'shotbrush-core/i18n';
import {
  closeSurface,
  reopenView,
  type ReopenTarget,
  type Surface,
  type View,
} from '@/utils/display-mode';
import {
  customProfiles,
  favorites,
  setupPending,
  supportCardHidden,
  welcomeDone,
} from '@/utils/preferences';
import {
  hasFavorites,
  knownProfiles,
  withSavedProfile,
  type AnyProfile,
  type CustomProfile,
} from '@/utils/profiles';
import {
  findTool,
  knownFavorites,
  toggleFavorite,
  type ToolGroup,
  type ToolId,
} from '@/utils/tools';
import { SurfaceContext } from '@/utils/surface-context';
import { useStoredValue } from '@/utils/use-stored-value';
import { errorMessage } from '@/utils/error-message';
import { ClosePanelButton } from './ClosePanelButton';
import { DisplayModeSwitch } from './DisplayModeSwitch';
import { HomeScreen, profilesButtonId, toolButtonId, type HomePosition } from './HomeScreen';
import { profileName } from './ProfileCards';
import { ProfilesScreen } from './ProfilesScreen';
import { ReportScreen } from './ReportScreen';
import { SettingsScreen } from './SettingsScreen';
import { SetupDialog } from './SetupDialog';
import { ToolScreen } from './ToolScreen';
import { WelcomeScreen } from './WelcomeScreen';
import { startTour, tourTool, type TourScreen } from './tour';
import './app.scss';

interface Status {
  isError: boolean;
  message: string;
}

const firstGroup: ToolGroup = 'seo';
const homeTop: HomePosition = { scrollY: 0, buttonId: null };

function toolPosition(toolId: ToolId): HomePosition {
  return { scrollY: 0, buttonId: toolButtonId(toolId) };
}

interface AppProps {
  surface: Surface;
  windowId: number;
  openSettings: boolean;
}

export function App({ surface, windowId, openSettings }: AppProps) {
  const [view, setView] = useState<View>(openSettings ? { name: 'settings' } : { name: 'home' });
  const [status, setStatus] = useState<Status | null>(null);
  const [hasNavigated, setHasNavigated] = useState(openSettings);
  const [homePosition, setHomePosition] = useState(homeTop);
  const [homeGroup, setHomeGroup] = useState(firstGroup);
  const storedFavorites = useStoredValue(favorites);
  const favoriteIds = knownFavorites(storedFavorites.value);
  const storedProfiles = useStoredValue(customProfiles);
  // Read here and not in the card: loaded late, it would change the page height after the scroll is restored.
  const cardHidden = useStoredValue(supportCardHidden);
  const welcome = useStoredValue(welcomeDone);
  const [welcomed, setWelcomed] = useState(false);
  const setup = useStoredValue(setupPending);
  const [setupDone, setSetupDone] = useState(false);
  const [tourRuns, setTourRuns] = useState(0);
  const endTour = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (welcome.error) {
      console.error('Panoplie: the state of the welcome screen could not be read.', welcome.error);
    }
  }, [welcome.error]);

  useEffect(() => {
    if (setup.error) {
      console.error('Panoplie: the state of the setup could not be read.', setup.error);
    }
  }, [setup.error]);

  useEffect(() => () => endTour.current?.(), []);

  useEffect(() => {
    if (cardHidden.error) {
      console.error('Panoplie: the support card setting could not be read.', cardHidden.error);
    }
  }, [cardHidden.error]);

  useEffect(() => {
    function reopen(target: ReopenTarget | null): void {
      if (target?.surface !== surface) {
        return;
      }
      setView(target.view);
      if (target.view.name === 'tool') {
        setHomePosition(toolPosition(target.view.toolId));
        setHomeGroup(findTool(target.view.toolId).group);
      } else {
        setHomePosition(homeTop);
      }
      reopenView.setValue(null).catch((error: unknown) => {
        console.error('Panoplie: the screen to reopen could not be cleared.', error);
      });
    }
    reopenView
      .getValue()
      .then(reopen, (error: unknown) =>
        console.error('Panoplie: the screen to reopen could not be read.', error),
      );
    // An already open side panel does not remount, so it follows the change instead.
    return reopenView.watch(reopen);
  }, [surface]);

  function navigate(next: View): void {
    setHasNavigated(true);
    setStatus(null);
    // Each screen opens at its top: the browser would keep the scroll of the previous one.
    window.scrollTo(0, 0);
    setView(next);
  }

  function onToggleFavorite(id: ToolId): void {
    // Not read yet, or unreadable: saving now would replace the whole stored list.
    if (storedFavorites.value === null) {
      return;
    }
    const name = i18n.t(`tools.${id}.name`);
    const added = !favoriteIds.includes(id);
    favorites.setValue(toggleFavorite(favoriteIds, id)).then(
      () =>
        setStatus({
          isError: false,
          message: i18n.t(added ? 'favorites.added' : 'favorites.removed', [name]),
        }),
      (error: unknown) =>
        setStatus({
          isError: true,
          message: i18n.t('favorites.error', [errorMessage(error)]),
        }),
    );
  }

  async function onOrderFavorites(ids: ToolId[], moved: ToolId): Promise<void> {
    try {
      await favorites.setValue(ids);
      const name = i18n.t(`tools.${moved}.name`);
      const position = String(ids.indexOf(moved) + 1);
      setStatus({
        isError: false,
        message: i18n.t('favorites.moved', [name, position, String(ids.length)]),
      });
    } catch (error: unknown) {
      setStatus({ isError: true, message: i18n.t('favorites.error', [errorMessage(error)]) });
    }
  }

  const goHome = () => navigate({ name: 'home' });

  // Driver.js looks for its next element right away: the screen must be there first.
  function showTourScreen(screen: TourScreen): void {
    flushSync(() => {
      setHomeGroup(screen === 'list' ? findTool(tourTool).group : firstGroup);
      navigate(screen === 'tool' ? { name: 'tool', toolId: tourTool } : { name: 'home' });
    });
  }

  function openTour(): void {
    flushSync(() => {
      setHomePosition(homeTop);
      setHomeGroup(firstGroup);
      // A new key gives a fresh home: a search or an edit in progress would hide some steps.
      setTourRuns((runs) => runs + 1);
      goHome();
    });
    endTour.current = startTour(showTourScreen);
  }

  async function saveProfile(saved: CustomProfile): Promise<boolean> {
    try {
      const list = knownProfiles(await customProfiles.getValue());
      const previous = list.find((profile) => profile.id === saved.id);
      await customProfiles.setValue(withSavedProfile(list, saved));
      // The profile in use was edited: the favorites follow it.
      if (previous && hasFavorites(previous, favoriteIds)) {
        await favorites.setValue(saved.favorites);
      }
    } catch (error: unknown) {
      setStatus({ isError: true, message: i18n.t('profiles.error', [errorMessage(error)]) });
      return false;
    }
    setStatus({ isError: false, message: i18n.t('profiles.saved', [saved.name]) });
    return true;
  }

  async function deleteProfile(deleted: CustomProfile): Promise<boolean> {
    try {
      const list = knownProfiles(await customProfiles.getValue());
      await customProfiles.setValue(list.filter((profile) => profile.id !== deleted.id));
    } catch (error: unknown) {
      setStatus({ isError: true, message: i18n.t('profiles.error', [errorMessage(error)]) });
      return false;
    }
    setStatus({ isError: false, message: i18n.t('profiles.deleted', [deleted.name]) });
    return true;
  }

  async function chooseLaterProfile(profile: AnyProfile): Promise<void> {
    try {
      await favorites.setValue(profile.favorites);
    } catch (error: unknown) {
      setStatus({ isError: true, message: i18n.t('welcome.error', [errorMessage(error)]) });
      return;
    }
    goHome();
    setStatus({ isError: false, message: i18n.t('welcome.added', [profileName(profile)]) });
  }

  async function chooseProfile(profile: AnyProfile | null): Promise<void> {
    try {
      if (profile) {
        await favorites.setValue(profile.favorites);
      }
      await setupPending.setValue(true);
      await welcomeDone.setValue(true);
    } catch (error: unknown) {
      setStatus({ isError: true, message: i18n.t('welcome.error', [errorMessage(error)]) });
      return;
    }
    setWelcomed(true);
    goHome();
  }

  function endSetup(): void {
    setSetupDone(true);
    openTour();
    setupPending
      .setValue(false)
      .catch((error: unknown) =>
        setStatus({ isError: true, message: i18n.t('welcome.error', [errorMessage(error)]) }),
      );
  }

  const displaySwitch = (
    <>
      <DisplayModeSwitch
        surface={surface}
        windowId={windowId}
        view={view}
        onStatus={(message, isError) => setStatus({ isError, message })}
      />
      {surface === 'sidepanel' && (
        <ClosePanelButton onError={(message) => setStatus({ isError: true, message })} />
      )}
    </>
  );

  // This tool lives in the page: an open panel would take a part of the width to capture.
  function startCapture(): void {
    Promise.all([openCaptureMenu(), closeSurface(surface)]).catch((error: unknown) =>
      setStatus({ isError: true, message: captureI18n.t('capture.error', [errorMessage(error)]) }),
    );
  }

  function leaveHome(next: View, buttonId: string | null = null): void {
    setHomePosition({ scrollY: window.scrollY, buttonId });
    navigate(next);
  }

  function openTool(toolId: ToolId, buttonId?: string): void {
    if (toolId === 'capture') {
      startCapture();
    } else {
      leaveHome({ name: 'tool', toolId }, buttonId);
    }
  }

  function switchTool(toolId: ToolId): void {
    if (toolId === 'capture') {
      startCapture();
      return;
    }
    setHomePosition(toolPosition(toolId));
    setHomeGroup(findTool(toolId).group);
    navigate({ name: 'tool', toolId });
  }

  const showWelcome = welcome.value === false && !welcomed;
  // A new language remounts the app on the settings: they must not flash before the welcome screen.
  const welcomeUnknown =
    (welcome.value === null && !welcome.error) || (setup.value === null && !setup.error);
  const showSetup = !showWelcome && !welcomeUnknown && setup.value === true && !setupDone;
  const shownView: View = showSetup ? { name: 'home' } : view;

  return (
    <SurfaceContext value={surface}>
      <div className={`app app--${surface}`}>
        {showWelcome && (
          <WelcomeScreen
            favorites={favoriteIds}
            languageChanged={openSettings}
            onChoose={chooseProfile}
          />
        )}
        {!showWelcome && shownView.name === 'home' && (
          <HomeScreen
            key={tourRuns}
            displaySwitch={displaySwitch}
            favorites={favoriteIds}
            favoritesError={storedFavorites.error}
            focusOnMount={hasNavigated}
            position={homePosition}
            group={homeGroup}
            showSupportCard={cardHidden.value === false}
            onGroupChange={setHomeGroup}
            onToggleFavorite={onToggleFavorite}
            onOrderFavorites={onOrderFavorites}
            onOpenTool={openTool}
            onOpenSettings={() => leaveHome({ name: 'settings' })}
            onOpenReport={() => leaveHome({ name: 'report' })}
            onOpenProfiles={() => leaveHome({ name: 'profiles' }, profilesButtonId)}
            onStartTour={openTour}
          />
        )}
        {!showWelcome && shownView.name === 'profiles' && (
          <ProfilesScreen
            displaySwitch={displaySwitch}
            favorites={favoriteIds}
            customProfiles={knownProfiles(storedProfiles.value)}
            profilesError={storedProfiles.error}
            focusOnMount={hasNavigated}
            onBack={goHome}
            onChoose={chooseLaterProfile}
            onSave={saveProfile}
            onDelete={deleteProfile}
          />
        )}
        {!showWelcome && shownView.name === 'tool' && (
          <ToolScreen
            key={shownView.toolId}
            surface={surface}
            windowId={windowId}
            displaySwitch={displaySwitch}
            toolId={shownView.toolId}
            favorites={favoriteIds}
            focusOnMount={hasNavigated}
            onBack={goHome}
            onOpenTool={switchTool}
          />
        )}
        {!showWelcome && shownView.name === 'report' && (
          <ReportScreen displaySwitch={displaySwitch} focusOnMount={hasNavigated} onBack={goHome} />
        )}
        {!showWelcome && !welcomeUnknown && shownView.name === 'settings' && (
          <SettingsScreen
            displaySwitch={displaySwitch}
            focusOnMount={hasNavigated}
            onBack={goHome}
          />
        )}
        {showSetup && <SetupDialog languageChanged={openSettings} onDone={endSetup} />}
        <p
          className={status?.isError ? 'app__status app__status--error' : 'app__status'}
          role="status"
        >
          {status?.message}
        </p>
      </div>
    </SurfaceContext>
  );
}
