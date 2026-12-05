import Disclaimer from "@/components/Disclaimer";
import MarkdownList from "@/components/MarkDownList";
import RatingCard from "@/components/RatingCard";
import SubstanceImage from "@/components/SubstanceImage";
import { cachedCombos, cachedPsychs, cachedRisks } from "@/lib/fetchData";
import { type ComboEntry, type PsychEntry } from "@/lib/types";
import { Link, useLocalSearchParams, useNavigation } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { confidence, risk } from "shared";

const App = () => {
  const navigation = useNavigation();
  const [idx, setIdx] = useState<Record<string, PsychEntry>>({});
  const [comboIdx, setComboIdx] = useState<Record<string, ComboEntry>>({});
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<any>(null);
  const { combo }: { combo: string } = useLocalSearchParams();
  const [psych1_slug, psych2_slug] = combo.split("|");

  useEffect(() => {
    Promise.all([cachedPsychs(), cachedCombos(), cachedRisks()])
      .then(([psychs, combos, data]) => {
        setIdx(Object.fromEntries(psychs.map((p) => [p.slug, p])));
        setComboIdx(Object.fromEntries(combos.map((c) => [c.slug, c])));
        setData(data);
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching data:", error);
        setError(error);
        setIsLoading(false);
      });
  }, []);

  const psych1 = idx[psych1_slug];
  const psych2 = idx[psych2_slug];
  const title = psych1 && psych2 ? `${psych1.data.title} + ${psych2.data.title}` : "Details";

  useEffect(() => {
    navigation.setOptions({ title });
  }, [navigation, title]);

  if (error) {
    return (
      <View>
        <Text>Error!: {String(error)}</Text>
      </View>
    );
  }

  if (isLoading || !psych1 || !psych2) {
    return (
      <View>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const pair = [psych1_slug, psych2_slug];
  const body = comboIdx[`${psych1_slug}_${psych2_slug}`]?.body ?? "";

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-950" edges={Platform.OS === "android" ? ["top", "bottom"] : []}>
      <ScrollView contentInsetAdjustmentBehavior="automatic">
        <View className="p-3">
          <Text className="text-2xl font-bold text-gray-900 dark:text-slate-100">{title}</Text>
          <RatingCard risk={risk(pair, data)} conf={confidence(pair, data)} />
          <View className="flex-row gap-2">
            {[psych1, psych2].map((entry) => (
              <Link key={entry.slug} href={{ pathname: "/details/[slug]", params: { slug: entry.slug } }} asChild>
                <Pressable className="flex-1 rounded-lg border border-gray-200 bg-white p-1 dark:border-slate-600 dark:bg-slate-800">
                  <Text className="px-1 pb-1 text-sm font-bold text-gray-800 dark:text-slate-100">{entry.data.title}</Text>
                  <SubstanceImage entry={entry} />
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
        {body ? (
          <MarkdownList str={body} />
        ) : (
          <View className="p-3">
            <Text className="text-gray-700 dark:text-slate-300">
              We are yet to identify an experience report or research publication on this combination. If you know of
              one, please share it with us.
            </Text>
          </View>
        )}
        <Disclaimer />
      </ScrollView>
    </SafeAreaView>
  );
};

export default App;
