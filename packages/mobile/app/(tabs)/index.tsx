import GridCell from "@/components/GridCell";
import KeySection, { RiskKey } from "@/components/KeySection";
import ModalPicker from "@/components/ModalPicker";
import {
  cachedPsychs,
  cachedRisks,
  DEFAULT_CHOSEN,
  type Filter,
  gridState,
  saveFilter,
  saveGridState,
  savedFilter,
} from "@/lib/fetchData";
import { type PsychEntry } from "@/lib/types";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const FILTER_KEY = "gridFilter";

const App = () => {
  const [mainlist, setMainlist] = useState<string[]>([]);
  const [risks, setRisks] = useState<any>(null);
  const [psychs, setPsychs] = useState<Record<string, PsychEntry>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const fetchAndSetData = async () => {
      try {
        const [psychs, risks, preselected, filter] = await Promise.all([
          cachedPsychs(),
          cachedRisks(),
          gridState(),
          savedFilter(FILTER_KEY),
        ]);
        const idx: Record<string, PsychEntry> = {};
        const list: Record<string, boolean> = {};
        for (const sub of psychs) {
          idx[sub.slug] = sub;
          list[sub.slug] = preselected.includes(sub.slug);
        }
        setRisks(risks);
        setChecked(list);
        setPsychs(idx);
        setMainlist(psychs.map((p) => p.slug));
        setFilter(filter);
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setIsLoading(false);
      }
    };

    fetchAndSetData();
  }, []);

  const chosen = useMemo(() => mainlist.filter((slug) => checked[slug]), [mainlist, checked]);

  useEffect(() => {
    if (!isLoading) saveGridState(chosen);
  }, [chosen, isLoading]);

  useEffect(() => {
    if (!isLoading) saveFilter(FILTER_KEY, filter);
  }, [filter, isLoading]);

  const isChecked = (target: string) => !!checked[target];
  const toggle = (target: string) => setChecked((prev) => ({ ...prev, [target]: !prev[target] }));
  const reset = () => {
    setChecked(Object.fromEntries(mainlist.map((slug) => [slug, DEFAULT_CHOSEN.includes(slug)])));
    setFilter("all");
  };
  const isDefault =
    filter === "all" && chosen.length === DEFAULT_CHOSEN.length && DEFAULT_CHOSEN.every((s) => checked[s]);

  const { chart, grid } = useMemo(() => {
    const chart = ["", ...chosen];
    const grid: string[][] = [];
    for (const subcol of chart) {
      for (const subrow of chart) {
        grid.push([subcol, subrow]);
      }
    }
    return { chart, grid };
  }, [chosen]);

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-slate-950">
      <View className="m-2 flex-1">
        <ModalPicker
          modalVisible={modalVisible}
          setModalVisible={setModalVisible}
          mainlist={mainlist}
          psychs={psychs}
          isChecked={isChecked}
          toggle={toggle}
          filter={filter}
          setFilter={setFilter}
          reset={reset}
          isDefault={isDefault}
        />

        <View className="m-2 flex-row gap-2">
          <Pressable accessibilityRole="button" className="flex-1 rounded-lg bg-violet-500 p-2" onPress={() => setModalVisible(true)}>
            <Text className="text-center font-bold text-white">Show Picker</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={reset}
            disabled={isDefault}
            className={`rounded-lg border border-gray-400 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800 ${isDefault ? "opacity-50" : ""}`}
          >
            <Text className="font-medium text-gray-900 dark:text-slate-100">Reset</Text>
          </Pressable>
        </View>
        {!modalVisible && (
          <ScrollView>
            <RiskKey />
            <ScrollView horizontal className="border-2 border-slate-900 dark:border-slate-500">
              <FlatList
                key={chart.join(",")}
                data={grid}
                numColumns={chart.length}
                scrollEnabled={false}
                renderItem={({ item, index }) => (
                  <GridCell
                    item={item}
                    index={index}
                    columns={chart.length}
                    psychs={psychs}
                    risks={risks}
                    isLoading={isLoading}
                  />
                )}
                keyExtractor={(item, index) => `${item[0]}-${item[1]}-${index}`}
              />
            </ScrollView>
            <KeySection />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

export default App;
