import CategoryFilter from "@/components/CategoryFilter";
import SubstanceImage from "@/components/SubstanceImage";
import { cachedPsychs, type Filter, saveFilter, savedFilter } from "@/lib/fetchData";
import { type PsychEntry } from "@/lib/types";
import * as ScreenOrientation from "expo-screen-orientation";
import { Link } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const FILTER_KEY = "psychoactivesFilter";

const App = () => {
  const [data, setData] = useState<PsychEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [numColumns, setNumColumns] = useState(3);
  const [filter, setFilter] = useState<Filter>("all");
  const [error, setError] = useState<any>(null);

  useEffect(() => {
    const fetchAndSetData = async () => {
      try {
        const [psychs, saved] = await Promise.all([cachedPsychs(), savedFilter(FILTER_KEY)]);
        setData(psychs);
        setFilter(saved);
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setIsLoading(false);
        setError(error);
      }
    };

    fetchAndSetData();
  }, []);

  useEffect(() => {
    const updateColumns = async () => {
      const orientation = await ScreenOrientation.getOrientationAsync();
      if (
        orientation === ScreenOrientation.Orientation.PORTRAIT_UP ||
        orientation === ScreenOrientation.Orientation.PORTRAIT_DOWN
      ) {
        setNumColumns(3);
      } else {
        setNumColumns(6);
      }
    };

    updateColumns();
    const subscription = ScreenOrientation.addOrientationChangeListener(updateColumns);
    return () => {
      subscription.remove();
    };
  }, []);

  const counts = useMemo(
    () => ({
      all: data.length,
      compound: data.filter((p) => p.data.category === "compound").length,
      natural: data.filter((p) => p.data.category === "natural").length,
    }),
    [data],
  );
  const shown = useMemo(
    () => data.filter((p) => filter === "all" || p.data.category === filter),
    [data, filter],
  );

  const choose = (next: Filter) => {
    setFilter(next);
    saveFilter(FILTER_KEY, next);
  };

  if (isLoading) {
    return (
      <View>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (error) {
    return (
      <View>
        <Text>Error!: {String(error)}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-950" edges={Platform.OS === "android" ? ["top"] : []}>
      <FlatList
        key={`flatlist-${numColumns}`}
        data={shown}
        numColumns={numColumns}
        contentContainerClassName="p-1"
        ListHeaderComponent={
          <View className="p-1 pb-2">
            <CategoryFilter value={filter} onChange={choose} counts={counts} />
          </View>
        }
        renderItem={({ item }) => (
          <View style={{ width: `${100 / numColumns}%` }} className="p-1">
            <Link href={{ pathname: "/details/[slug]", params: { slug: item.slug } }} asChild>
              <Pressable className="h-full overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800">
                <Text className="min-h-10 px-2 py-1.5 text-sm font-bold leading-tight text-gray-800 dark:text-slate-100">
                  {item.data.title}
                </Text>
                <View className="mt-auto p-1">
                  <SubstanceImage entry={item} />
                </View>
              </Pressable>
            </Link>
          </View>
        )}
        keyExtractor={(item) => item.slug}
      />
    </SafeAreaView>
  );
};

export default App;
