import { useState, type ReactNode } from 'react';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { hasFavorites, profiles, type AnyProfile, type CustomProfile } from '@/utils/profiles';
import type { ToolId } from '@/utils/tools';
import { ErrorText } from './ErrorText';
import { ProfileCards } from './ProfileCards';
import { ProfileForm } from './ProfileForm';
import { ScreenHeader } from './ScreenHeader';
import './profiles-screen.scss';

interface ProfilesScreenProps {
  displaySwitch: ReactNode;
  favorites: ToolId[];
  customProfiles: CustomProfile[];
  profilesError: unknown;
  focusOnMount: boolean;
  onBack: () => void;
  onChoose: (profile: AnyProfile) => void;
  onSave: (profile: CustomProfile) => Promise<boolean>;
  onDelete: (profile: CustomProfile) => Promise<boolean>;
}

export function ProfilesScreen({
  displaySwitch,
  favorites,
  customProfiles,
  profilesError,
  focusOnMount,
  onBack,
  onChoose,
  onSave,
  onDelete,
}: ProfilesScreenProps) {
  const [draft, setDraft] = useState<CustomProfile | null>(null);
  const [hasEdited, setHasEdited] = useState(false);
  const unsaved =
    favorites.length > 0 &&
    ![...profiles, ...customProfiles].some((profile) => hasFavorites(profile, favorites));

  function edit(profile: CustomProfile | null): void {
    window.scrollTo(0, 0);
    setHasEdited(true);
    setDraft(profile);
  }

  function create(tools: ToolId[]): void {
    edit({ id: crypto.randomUUID(), name: '', favorites: tools });
  }

  // On a failure the form stays open, so that nothing typed is lost.
  async function closeAfter(change: Promise<boolean>): Promise<void> {
    if (await change) {
      edit(null);
    }
  }

  if (draft !== null) {
    return (
      <ProfileForm
        displaySwitch={displaySwitch}
        profile={draft}
        isNew={!customProfiles.some((profile) => profile.id === draft.id)}
        onBack={() => edit(null)}
        onSave={(profile) => closeAfter(onSave(profile))}
        onDelete={(profile) => closeAfter(onDelete(profile))}
      />
    );
  }

  return (
    <>
      <ScreenHeader
        title={i18n.t('welcome.open')}
        focusOnMount={focusOnMount || hasEdited}
        onBack={onBack}
      >
        {displaySwitch}
      </ScreenHeader>
      <main className="profiles-screen">
        <p className="profiles-screen__intro">{i18n.t('welcome.openHelp')}</p>
        {profilesError ? (
          <ErrorText>{i18n.t('profiles.loadError', [errorMessage(profilesError)])}</ErrorText>
        ) : (
          unsaved && (
            <div className="profiles-screen__unsaved">
              <p className="profiles-screen__text">{i18n.t('profiles.unsaved')}</p>
              <button className="button" type="button" onClick={() => create(favorites)}>
                {i18n.t('profiles.keep')}
              </button>
            </div>
          )
        )}
        <ProfileCards
          favorites={favorites}
          customProfiles={customProfiles}
          ownLabel={i18n.t('profiles.create')}
          onChoose={onChoose}
          onChooseOwn={() => create([])}
          onEdit={edit}
        />
      </main>
    </>
  );
}
