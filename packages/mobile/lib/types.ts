export interface DosageTable {
  title: string;
  threshold: string;
  light: string;
  common: string;
  strong: string;
  heavy: string;
}

export interface DurationChart {
  total: string;
  onset: string;
  coming_up: string;
  plateau: string;
  coming_down: string;
}

export interface Structure {
  pubchem_cid?: number;
  formula?: string;
  name?: string;
  note?: string;
  replaces_image: boolean;
}

export type Category = "compound" | "natural" | "practice";

export interface PsychData {
  title: string;
  category: Category;
  image_caption?: string;
  has_photo: boolean;
  aka?: string[];
  family_members?: string[];
  positive_effects: string;
  negative_effects: string;
  neutral_effects: string;
  dosage_table: DosageTable;
  duration_chart_title: string;
  duration_chart: DurationChart;
  warnings?: string;
  structure?: Structure;
}

export interface PsychEntry {
  slug: string;
  data: PsychData;
}

export interface ComboEntry {
  slug: string;
  title: string;
  body: string;
}
