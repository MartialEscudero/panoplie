import { useEffect } from 'react';
import { i18n } from '@/utils/i18n';
import type { AnyProfile } from '@/utils/profiles';
import type { ToolId } from '@/utils/tools';
import { Credit } from './Credit';
import { Logo } from './Icon';
import { LanguageSetting } from './LanguageSetting';
import { ProfileCards } from './ProfileCards';
import './welcome-screen.scss';

interface WelcomeScreenProps {
  favorites: ToolId[];
  languageChanged: boolean;
  onChoose: (profile: AnyProfile | null) => void;
}

export function WelcomeScreen({ favorites, languageChanged, onChoose }: WelcomeScreenProps) {
  useEffect(() => {
    document.title = i18n.t('welcome.title');
  }, []);

  return (
    <>
      <main className="welcome-screen">
        <header className="welcome-screen__hero">
          <Logo large />
          <h1 className="welcome-screen__title">{i18n.t('welcome.title')}</h1>
          <p className="welcome-screen__intro">{i18n.t('welcome.intro')}</p>
        </header>
        <section className="welcome-screen__section" aria-labelledby="welcome-profiles">
          <h2 id="welcome-profiles" className="welcome-screen__question">
            {i18n.t('welcome.question')}
          </h2>
          <ProfileCards
            favorites={favorites}
            ownLabel={i18n.t('welcome.own')}
            onChoose={onChoose}
            onChooseOwn={() => onChoose(null)}
          />
          <p className="welcome-screen__help">{i18n.t('welcome.help')}</p>
        </section>
      </main>
      <footer className="welcome-footer">
        <LanguageSetting compact focusOnMount={languageChanged} />
        <Credit />
      </footer>
    </>
  );
}
