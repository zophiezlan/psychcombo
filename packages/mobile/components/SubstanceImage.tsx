import { structureSvg } from "@/lib/fetchData";
import { useInk } from "@/lib/theme";
import { type PsychEntry } from "@/lib/types";
import React from "react";
import { Image, View } from "react-native";
import { SvgXml } from "react-native-svg";

export function StructureImage({ slug, label }: { slug: string; label?: string }) {
  const { text } = useInk();
  const svg = structureSvg(slug);
  if (!svg) return null;
  return (
    <View style={{ aspectRatio: 4 / 3 }} className="w-full" accessible accessibilityRole="image" accessibilityLabel={label}>
      <SvgXml xml={svg} width="100%" height="100%" color={text} />
    </View>
  );
}

export function PhotoImage({ entry }: { entry: PsychEntry }) {
  return (
    <View style={{ aspectRatio: 4 / 3 }} className="w-full rounded-md bg-white p-1">
      <Image
        source={{ uri: "i_" + entry.slug.replaceAll("-", "_") }}
        accessibilityLabel={entry.data.image_caption ?? entry.data.title}
        resizeMode="contain"
        className="h-full w-full"
      />
    </View>
  );
}

export default function SubstanceImage({ entry }: { entry: PsychEntry }) {
  if (entry.data.structure?.replaces_image) {
    return <StructureImage slug={entry.slug} label={`Chemical structure of ${entry.data.title}`} />;
  }
  return <PhotoImage entry={entry} />;
}
