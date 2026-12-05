import { StructureImage } from "@/components/SubstanceImage";
import { type PsychEntry } from "@/lib/types";
import React from "react";
import { Linking, Text, View } from "react-native";

export default function StructureFigure({ entry }: { entry: PsychEntry }) {
  const s = entry.data.structure;
  if (!s) return null;
  const label = s.note
    ? `General chemical structure of ${entry.data.title}, where ${s.note}`
    : `Chemical structure of ${s.name ?? entry.data.title}${s.formula ? ` (${s.formula})` : ""}`;
  return (
    <View className="w-full items-center">
      <View className="w-full max-w-md">
        <StructureImage slug={entry.slug} label={label} />
      </View>
      {s.name && (
        <Text className="mt-2 text-center text-sm font-medium text-gray-800 dark:text-slate-200">
          {s.name.includes(" and ") ? "Representatives" : "Representative"}: {s.name}
        </Text>
      )}
      {s.note && <Text className="text-center text-sm text-gray-600 dark:text-slate-400">{s.note}</Text>}
      {(s.formula || s.pubchem_cid) && (
        <Text className="text-center text-sm text-gray-600 dark:text-slate-400">
          {s.formula}
          {s.formula && s.pubchem_cid ? " · " : ""}
          {s.pubchem_cid && (
            <Text
              className="underline"
              accessibilityRole="link"
              onPress={() => Linking.openURL(`https://pubchem.ncbi.nlm.nih.gov/compound/${s.pubchem_cid}`)}
            >
              PubChem {s.pubchem_cid}
            </Text>
          )}
        </Text>
      )}
    </View>
  );
}
