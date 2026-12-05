import combos from "shared/combos.json";
import risks from "shared/risks.json";
import psychoactives from "shared/psychoactives.json";
import structures from "shared/structures.json";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { type ComboEntry, type PsychEntry } from "@/lib/types";

export const DEFAULT_CHOSEN = ["alcohol", "cannabis-species", "cocaine", "ketamine"];

export type Filter = "all" | "compound" | "natural";

export const cachedPsychs = async () => psychoactives as PsychEntry[];
export const cachedRisks = async () => risks;
export const cachedCombos = async () => combos as ComboEntry[];

export function structureSvg(slug: string): string | undefined {
  return (structures as Record<string, string>)[slug];
}

export async function gridState(): Promise<string[]> {
  const raw = await AsyncStorage.getItem("chosenPsychs");
  if (raw) {
    const known = new Set((psychoactives as PsychEntry[]).map((p) => p.slug));
    return (JSON.parse(raw) as string[]).filter((slug) => known.has(slug));
  }
  return DEFAULT_CHOSEN;
}

export async function saveGridState(state: string[]): Promise<void> {
  await AsyncStorage.setItem("chosenPsychs", JSON.stringify(state));
}

export async function savedFilter(key: string): Promise<Filter> {
  const raw = await AsyncStorage.getItem(key);
  return raw === "compound" || raw === "natural" ? raw : "all";
}

export async function saveFilter(key: string, filter: Filter): Promise<void> {
  await AsyncStorage.setItem(key, filter);
}
