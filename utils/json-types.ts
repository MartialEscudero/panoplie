export function ownTypes(value: unknown): string[] {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return [];
  }
  const type = (value as Record<string, unknown>)['@type'];
  return (Array.isArray(type) ? type : [type]).filter(
    (item): item is string => typeof item === 'string',
  );
}
