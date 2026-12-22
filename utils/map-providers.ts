export const mapProviders = ['openStreetMap', 'googleMaps', 'appleMaps', 'bingMaps'] as const;

export type MapProvider = (typeof mapProviders)[number];

export function mapUrl(provider: MapProvider, latitude: string, longitude: string): string {
  switch (provider) {
    case 'openStreetMap':
      return `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=15/${latitude}/${longitude}`;
    case 'googleMaps':
      return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
    case 'appleMaps':
      return `https://maps.apple.com/?ll=${latitude},${longitude}&q=${latitude},${longitude}`;
    case 'bingMaps':
      return `https://www.bing.com/maps?cp=${latitude}~${longitude}&lvl=15&sp=point.${latitude}_${longitude}_`;
  }
}
