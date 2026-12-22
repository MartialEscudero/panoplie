import { ChevronDown, Languages } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { errorMessage } from '@/utils/error-message';
import { i18n, language, type Language } from '@/utils/i18n';
import { useStoredValue } from '@/utils/use-stored-value';
import { ErrorText } from './ErrorText';
import { Icon } from './Icon';
import './language-setting.scss';

interface LanguageSettingProps {
  compact?: boolean;
  focusOnMount?: boolean;
}

export function LanguageSetting({ compact = false, focusOnMount = false }: LanguageSettingProps) {
  const selectRef = useRef<HTMLSelectElement>(null);
  const stored = useStoredValue(language);
  const [saveError, setSaveError] = useState<string | null>(null);
  // Each language keeps its own name, so it can be found whatever the current language.
  const options: { value: Language; label: string; lang?: string }[] = [
    { value: 'system', label: i18n.t('settings.language.system') },
    { value: 'fr', label: 'Français', lang: 'fr' },
    { value: 'en', label: 'English', lang: 'en' },
    { value: 'es', label: 'Español', lang: 'es' },
    { value: 'de', label: 'Deutsch', lang: 'de' },
  ];
  // The compact form names the language on screen: "Browser" would not help someone who cannot read it.
  const shownOptions = compact ? options.filter((option) => option.value !== 'system') : options;
  const current =
    compact && stored.value === 'system'
      ? options.find((option) => option.lang === i18n.t('lang'))?.value
      : stored.value;
  const isLoaded = stored.value !== null;

  // A disabled list cannot take the focus: it waits for the stored language.
  useEffect(() => {
    if (focusOnMount && isLoaded) {
      selectRef.current?.focus();
    }
  }, [focusOnMount, isLoaded]);

  const error =
    saveError ??
    (stored.error === null
      ? null
      : i18n.t('settings.language.loadError', [errorMessage(stored.error)]));

  function select(value: Language): void {
    setSaveError(null);
    language.setValue(value).catch((reason: unknown) => {
      setSaveError(i18n.t('settings.language.error', [errorMessage(reason)]));
    });
  }

  return (
    <div className={compact ? 'language-setting language-setting--compact' : 'language-setting'}>
      <div className="language-setting__row">
        <label
          className={compact ? 'visually-hidden' : 'language-setting__label'}
          htmlFor="language"
        >
          {i18n.t('settings.language.legend')}
        </label>
        <span className="language-setting__field">
          {compact && (
            <span className="language-setting__icon">
              <Icon icon={Languages} small />
            </span>
          )}
          <select
            ref={selectRef}
            id="language"
            className={
              compact
                ? 'language-setting__select language-setting__select--compact'
                : 'language-setting__select'
            }
            value={current ?? undefined}
            disabled={!isLoaded}
            onChange={(event) => select(event.target.value as Language)}
          >
            {shownOptions.map((option) => (
              <option key={option.value} value={option.value} lang={option.lang}>
                {option.label}
              </option>
            ))}
          </select>
          <span className="language-setting__arrow">
            <Icon icon={ChevronDown} small />
          </span>
        </span>
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
