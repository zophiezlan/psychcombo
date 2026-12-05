import Disclaimer from "@/components/Disclaimer";
import StructureFigure from "@/components/StructureFigure";
import { PhotoImage } from "@/components/SubstanceImage";
import { cachedPsychs } from "@/lib/fetchData";
import { type PsychEntry } from "@/lib/types";
import AntDesign from "@expo/vector-icons/AntDesign";
import { useLocalSearchParams, useNavigation } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, Platform, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { risk_to_bg } from "shared";

function Table({ title, head, rows }: { title: string; head: [string, string]; rows: [string, string][] }) {
  return (
    <View className="p-4">
      {title ? <Text className="mb-4 text-lg font-bold text-gray-900 dark:text-slate-100">{title}</Text> : null}
      <View className="mb-2 flex-row border-b border-gray-300 dark:border-slate-600">
        {head.map((h, i) => (
          <Text key={i} className="w-1/2 text-center font-semibold text-gray-900 dark:text-slate-100">
            {h}
          </Text>
        ))}
      </View>
      {rows.map(([label, value]) => (
        <View key={label} className="flex-row border-b border-gray-300 py-2 dark:border-slate-600">
          <Text className="w-1/2 text-center text-gray-800 dark:text-slate-200">{label}</Text>
          <Text className="w-1/2 text-center text-gray-800 dark:text-slate-200">{value}</Text>
        </View>
      ))}
    </View>
  );
}

const App = () => {
  const navigation = useNavigation();
  const [data, setData] = useState<PsychEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const { slug }: { slug: string } = useLocalSearchParams();

  useEffect(() => {
    cachedPsychs()
      .then((psychs) => {
        setData(psychs);
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
        setError(error);
        setIsLoading(false);
      });
  }, []);

  const entry = useMemo(() => data.find((p) => p.slug === slug) ?? null, [data, slug]);

  useEffect(() => {
    navigation.setOptions({ title: entry?.data.title ?? "Details" });
  }, [navigation, entry]);

  if (error) {
    return (
      <View>
        <Text>Error!: {String(error)}</Text>
      </View>
    );
  }

  if (isLoading || !entry) {
    return (
      <View>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const d = entry.data;
  const species = d.title.toLowerCase().endsWith("species");
  const kind = species ? "species" : "drug";
  const kinds = species ? "species" : "drugs";

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-950" edges={Platform.OS === "android" ? ["top", "bottom"] : []}>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View className="p-2">
          <Text className="mb-2 text-2xl font-bold text-gray-900 dark:text-slate-100">{d.title}</Text>
          {d.structure?.replaces_image ? (
            <StructureFigure entry={entry} />
          ) : (
            <View className="gap-4">
              <View>
                <PhotoImage entry={entry} />
                {d.image_caption && (
                  <Text className="mt-1 text-xs italic text-gray-600 dark:text-slate-400">{d.image_caption}</Text>
                )}
              </View>
              <StructureFigure entry={entry} />
            </View>
          )}
        </View>
        <View className="gap-2 p-2">
          {d.warnings && (
            <Text className={`rounded px-3 py-2 text-black ${risk_to_bg("SR")}`}>WARNING: {d.warnings}</Text>
          )}
          {d.family_members && (
            <Text className="text-gray-800 dark:text-slate-200">
              {d.title} is not just one {kind}; {d.title} is a group of {kinds}.{" "}
              {species ? "Species" : "Drugs"} in this group include {d.family_members.join(", ")}.{" "}
              {species ? "Species" : "Drugs"} within the same group can have very different dosages and very different
              effects.
            </Text>
          )}
          {d.aka && (
            <Text className="text-gray-800 dark:text-slate-200">
              <Text className="font-bold">Commonly known as: </Text>
              {d.aka.join(", ")}
            </Text>
          )}
          <Text className="mt-2 text-xl font-bold text-gray-900 dark:text-slate-100">Effects</Text>
          <Text className="text-gray-800 dark:text-slate-200">
            <AntDesign name="up" size={14} color="green" /> {d.positive_effects}
          </Text>
          <Text className="text-gray-800 dark:text-slate-200">
            <AntDesign name="exclamation-circle" size={14} color="grey" /> {d.neutral_effects}
          </Text>
          <Text className="text-gray-800 dark:text-slate-200">
            <AntDesign name="down" size={14} color="red" /> {d.negative_effects}
          </Text>
        </View>
        <Table
          title={d.dosage_table.title}
          head={["Effect", "Dose"]}
          rows={[
            ["Threshold", d.dosage_table.threshold],
            ["Light", d.dosage_table.light],
            ["Common", d.dosage_table.common],
            ["Strong", d.dosage_table.strong],
            ["Heavy", d.dosage_table.heavy],
          ]}
        />
        <View className="px-4">
          <Text className="text-lg font-bold text-gray-900 dark:text-slate-100">{d.duration_chart_title}</Text>
          <Image
            source={{ uri: `https://psychcombo.com/charts/${slug}.png` }}
            accessibilityLabel={`${d.duration_chart_title} chart`}
            className="mt-3 h-64 w-full rounded-lg bg-white"
            resizeMode="contain"
          />
        </View>
        <Table
          title=""
          head={["", "Duration"]}
          rows={[
            ["Total", d.duration_chart.total],
            ["Onset", d.duration_chart.onset],
            ["Coming Up", d.duration_chart.coming_up],
            ["Plateau", d.duration_chart.plateau],
            ["Coming Down", d.duration_chart.coming_down],
          ]}
        />
        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
};

export default App;
