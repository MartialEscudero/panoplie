import type { ReactNode } from 'react';
import { browser } from 'wxt/browser';
import { i18n } from '@/utils/i18n';
import shotbrushLogo from '@/assets/shotbrush.svg';
import { contributeUrl, issueReportUrl, shotbrushUrl, storeReviewUrl } from '@/utils/support-links';
import { Credit } from './Credit';
import { DisplayModeSetting } from './DisplayModeSetting';
import { HighlightColorPicker } from './HighlightColorPicker';
import { LanguageSetting } from './LanguageSetting';
import { PaletteSetting } from './PaletteSetting';
import {
  ExternalLink,
  GitPullRequest,
  MessageSquareWarning,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { FullLogo, Icon } from './Icon';
import { ScreenHeader } from './ScreenHeader';
import { SettingsReset } from './SettingsReset';
import { SettingsTransfer } from './SettingsTransfer';
import { ShortcutSetting } from './ShortcutSetting';
import { ThemeSetting } from './ThemeSetting';
import './settings-screen.scss';

interface SettingsScreenProps {
  displaySwitch: ReactNode;
  focusOnMount: boolean;
  onBack: () => void;
}

export function SettingsScreen({ displaySwitch, focusOnMount, onBack }: SettingsScreenProps) {
  const reviewUrl = storeReviewUrl(import.meta.env.BROWSER);
  const links = [
    {
      href: reviewUrl,
      icon: <Icon icon={Star} />,
      label: i18n.t('support.rate'),
      hint: i18n.t(reviewUrl === null ? 'support.rateSoon' : 'support.rateHint'),
    },
    {
      href: issueReportUrl,
      icon: <Icon icon={MessageSquareWarning} />,
      label: i18n.t('support.report'),
      hint: i18n.t('support.reportHint'),
    },
    {
      href: contributeUrl,
      icon: <Icon icon={GitPullRequest} />,
      label: i18n.t('settings.about.contribute'),
      hint: i18n.t('settings.about.contributeHint'),
    },
    {
      href: shotbrushUrl,
      icon: <img className="settings-screen__link-logo" src={shotbrushLogo} alt="" />,
      label: i18n.t('support.shotbrush'),
      hint: i18n.t('support.shotbrushHint'),
    },
  ];

  return (
    <>
      <ScreenHeader title={i18n.t('settings.title')} focusOnMount={focusOnMount} onBack={onBack}>
        {displaySwitch}
      </ScreenHeader>
      <main className="settings-screen">
        <section className="settings-screen__section" aria-labelledby="settings-display">
          <h2 id="settings-display" className="settings-screen__heading">
            {i18n.t('settings.sections.display')}
          </h2>
          <div className="settings-screen__card">
            <div className="settings-screen__row">
              <DisplayModeSetting />
            </div>
            <div className="settings-screen__row">
              <PaletteSetting />
            </div>
            <div className="settings-screen__row">
              <ThemeSetting />
            </div>
            <div className="settings-screen__row">
              <LanguageSetting />
            </div>
            <div className="settings-screen__row">
              <HighlightColorPicker
                legend={i18n.t('highlight.title')}
                note={i18n.t('highlight.general')}
              />
            </div>
          </div>
        </section>
        <section className="settings-screen__section" aria-labelledby="settings-access">
          <h2 id="settings-access" className="settings-screen__heading">
            {i18n.t('settings.sections.access')}
          </h2>
          <div className="settings-screen__card">
            <div className="settings-screen__row">
              <ShortcutSetting />
            </div>
            <div className="settings-screen__row">
              <h3 className="settings-screen__label">{i18n.t('settings.transfer.title')}</h3>
              <SettingsTransfer />
            </div>
            <div className="settings-screen__row">
              <h3 className="settings-screen__label">{i18n.t('settings.reset.title')}</h3>
              <SettingsReset />
            </div>
          </div>
        </section>
        <section className="settings-screen__section" aria-labelledby="settings-about">
          <h2 id="settings-about" className="settings-screen__heading">
            {i18n.t('settings.about.title')}
          </h2>
          <ul className="settings-screen__links">
            {links.map((link) => {
              const content = (
                <>
                  {link.icon}
                  <span className="settings-screen__link-text">
                    <span className="settings-screen__link-label">{link.label}</span>
                    <span className="settings-screen__link-hint">{link.hint}</span>
                  </span>
                </>
              );
              return (
                <li key={link.label} className="settings-screen__link-item">
                  {link.href === null ? (
                    <button
                      className="settings-screen__link settings-screen__link--disabled"
                      type="button"
                      disabled
                    >
                      {content}
                    </button>
                  ) : (
                    <a
                      className="settings-screen__link"
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {content}
                      <Icon icon={ExternalLink} small />
                      <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="settings-screen__privacy">
            <Icon icon={ShieldCheck} />
            <p className="settings-screen__privacy-text">
              <strong className="settings-screen__privacy-title">
                {i18n.t('settings.about.privacy')}
              </strong>
              {i18n.t('settings.about.privacyHint')}
            </p>
          </div>
          <div className="settings-screen__signature">
            <FullLogo stacked />
            <p className="settings-screen__version">
              {i18n.t('settings.about.version', [browser.runtime.getManifest().version])}
            </p>
            <div className="settings-screen__credit">
              <Credit />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
