/** Named designs keep their identity even when fielded in numbers. */
export const namedHulls: ReadonlyMap<string, string> = new Map([
  ['sovereign', 'Sovereign'],
  ['normandy_sr2', 'SSV Normandy SR-2'],
  ['normandy_sr3', 'SSV Normandy SR-3'],
  ['utah_sr4', 'SSV Utah SR-4'],
  ['cerberus_klendagon', 'Project Klendagon'],
]);

export const isUniqueHull = (id: string): boolean => namedHulls.has(id);

/** Number copies in deployment order across teams and waves. Hand-authored
 * callsigns take precedence over the default name. */
export function deploymentName(id: string, ordinal: number, explicit?: string): string | undefined {
  const base = namedHulls.get(id);
  if (!base || (explicit?.trim() && explicit !== base)) return explicit;
  return ordinal === 1 ? base : `${base} · ${String(ordinal).padStart(2, '0')}`;
}
