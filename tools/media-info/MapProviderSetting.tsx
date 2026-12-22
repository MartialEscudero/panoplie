import { useState } from 'react';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { mapProviders, type MapProvider } from '@/utils/map-providers';
import { mapProvider } from '@/utils/preferences';
import { useStoredValue } from '@/utils/use-stored-value';
import { ErrorText } from '@/components/ErrorText';
import { SegmentedControl } from '@/components/SegmentedControl';
import './map-provider-setting.scss';

export function MapProviderSetting() {
  const stored = useStoredValue(mapProvider);
  const [saveError, setSaveError] = useState<string | null>(null);
  const error =
    saveError ??
    (stored.error === null
      ? null
      : i18n.t('mediaInfo.mapProvider.loadError', [errorMessage(stored.error)]));

  function select(value: MapProvider): void {
    setSaveError(null);
    mapProvider.setValue(value).catch((reason: unknown) => {
      setSaveError(i18n.t('mediaInfo.mapProvider.error', [errorMessage(reason)]));
    });
  }

  return (
    <div className="map-provider-setting">
      <SegmentedControl
        name="map-provider"
        legend={i18n.t('mediaInfo.mapProvider.legend')}
        help={i18n.t('mediaInfo.mapProvider.help')}
        options={mapProviders.map((provider) => ({
          value: provider,
          label: i18n.t(`mapProviders.${provider}`),
        }))}
        value={stored.value}
        columns={2}
        card
        onChange={select}
      />
      {error && <ErrorText>{error}</ErrorText>}
    </div>
  );
}
