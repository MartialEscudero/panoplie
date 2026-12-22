import { FileCode, Paintbrush, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { PageScanStatus } from '@/components/PageScanStatus';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { needsSiteAccess, requestSiteAccess } from '@/utils/site-access';
import { isScriptBlockingSupported, setScriptsBlocked, setStylesDisabled } from './toggles';
import { usePageToggles } from './use-page-toggles';
import './page-toggles-tool.scss';

interface ToggleSectionProps {
  id: string;
  icon: LucideIcon;
  title: string;
  label: string;
  checked: boolean;
  notice: string | null;
  error: string | null;
  help: string[];
  onChange: (checked: boolean) => void;
}

function ToggleSection({
  id,
  icon,
  title,
  label,
  checked,
  notice,
  error,
  help,
  onChange,
}: ToggleSectionProps) {
  return (
    <section className="page-toggles__section" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="page-toggles__title">
        <span className="page-toggles__icon">
          <Icon icon={icon} small />
        </span>
        {title}
      </h2>
      <div className="switch-group">
        {notice === null ? (
          <Switch id={`${id}-switch`} label={label} checked={checked} grouped onChange={onChange} />
        ) : (
          <p className="page-toggles__notice">{notice}</p>
        )}
        <div className="switch-group__help">
          {help.map((text) => (
            <p key={text} className="switch-group__text">
              {text}
            </p>
          ))}
        </div>
      </div>
      {error !== null && <ErrorText>{error}</ErrorText>}
    </section>
  );
}

function scriptsNotice(host: string | null): string | null {
  if (!isScriptBlockingSupported) {
    return i18n.t('pageToggles.javascript.unsupportedBrowser');
  }
  return host === null ? i18n.t('pageToggles.javascript.unsupportedPage') : null;
}

export function PageTogglesTool({ onRescan }: ToolViewProps) {
  const { scan, update } = usePageToggles();
  const [scriptsError, setScriptsError] = useState<string | null>(null);
  const [stylesError, setStylesError] = useState<string | null>(null);

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const { tabId } = scan;
  const { host, scriptsBlocked, stylesDisabled, stylesUnreadable } = scan.data;

  function changeScripts(blocked: boolean): void {
    if (host === null) {
      return;
    }
    setScriptsError(null);
    const fail = (reason: unknown) => {
      update({ scriptsBlocked: !blocked });
      setScriptsError(i18n.t('pageToggles.error', [errorMessage(reason)]));
    };
    const apply = () => {
      update({ scriptsBlocked: blocked });
      setScriptsBlocked(tabId, host, blocked).catch(fail);
    };
    if (!blocked || !needsSiteAccess) {
      apply();
      return;
    }
    // The request must start during the click: the browser only shows it for a user action.
    requestSiteAccess(host).then((granted) => {
      if (granted) {
        apply();
      } else {
        setScriptsError(i18n.t('pageToggles.javascript.refused', [host]));
      }
    }, fail);
  }

  function changeStyles(disabled: boolean): void {
    setStylesError(null);
    update({ stylesDisabled: disabled });
    setStylesDisabled(tabId, disabled).catch((reason: unknown) => {
      update({ stylesDisabled: !disabled });
      setStylesError(i18n.t('pageToggles.error', [errorMessage(reason)]));
    });
  }

  return (
    <div className="page-toggles">
      <ToggleSection
        id="page-toggles-javascript"
        icon={FileCode}
        title={i18n.t('pageToggles.javascript.title')}
        label={i18n.t('pageToggles.javascript.label', [host ?? ''])}
        checked={scriptsBlocked}
        notice={scriptsNotice(host)}
        error={scriptsError}
        help={[
          i18n.t('pageToggles.javascript.help'),
          ...(needsSiteAccess ? [i18n.t('pageToggles.javascript.siteAccess')] : []),
          i18n.t('pageToggles.javascript.noscript'),
        ]}
        onChange={changeScripts}
      />
      <ToggleSection
        id="page-toggles-css"
        icon={Paintbrush}
        title={i18n.t('pageToggles.css.title')}
        label={i18n.t('pageToggles.css.label')}
        checked={stylesDisabled === true}
        notice={
          stylesUnreadable === null ? null : i18n.t('pageToggles.css.noAccess', [stylesUnreadable])
        }
        error={stylesError}
        help={[i18n.t('pageToggles.css.help'), i18n.t('pageToggles.css.attributes')]}
        onChange={changeStyles}
      />
    </div>
  );
}
