import type { ISO } from 'types/csc';
import frameworks from './frameworks';

export const MATRIX_QUERY_VALUE = 'matrix';

export type ExactControlSelection = {
  framework: ISO;
  section: string;
  control: string;
};

type Selection =
  | ExactControlSelection
  | {
      framework?: ISO | typeof MATRIX_QUERY_VALUE;
      section?: string;
      control?: undefined;
    };

type Query = Record<string, string | string[] | undefined>;

export function resolveCscSelection(
  enabled: ISO[],
  query: Query
): Selection | null {
  const { framework, section, control } = query;
  if (framework === MATRIX_QUERY_VALUE) {
    return section === undefined && control === undefined
      ? { framework: MATRIX_QUERY_VALUE }
      : null;
  }

  const selected =
    framework === undefined
      ? enabled[0]
      : enabled.find((id) => id === framework);
  if (!selected) {
    return framework === undefined &&
      section === undefined &&
      control === undefined
      ? {}
      : null;
  }

  const catalog = frameworks[selected];
  const selectedSection = catalog.sections.find(({ id }) => id === section);
  if (section !== undefined && !selectedSection) return null;
  if (control !== undefined) {
    if (framework === undefined || !selectedSection) return null;
    const entry = catalog.controls.find(
      ({ id, sectionId }) => id === control && sectionId === selectedSection.id
    );
    if (!entry) return null;
    return {
      framework: selected,
      section: selectedSection.id,
      control: entry.id,
    };
  }

  return { framework: selected, section: selectedSection?.id };
}
