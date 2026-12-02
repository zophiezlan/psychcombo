import GridCell from "@/components/GridCell";
import KeySection from "@/components/KeySection";
import ModalPicker from "@/components/ModalPicker";
import {
  cachedPsychs,
  cachedRisks,
  gridState,
  saveGridState,
} from "@/lib/fetchData";
import { type PsychEntry } from "@/lib/types";
import React, { useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  SectionList,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const App = () => {
  const [mainlist, setMainlist] = useState<any[]>([]);
  const [risks, setRisks] = useState<any>(null);
  const [psychs, setPsychs] = useState<Record<string, PsychEntry>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentState, setState] = useState<{
    checked_boxes: { [key: string]: boolean };
  }>({ checked_boxes: {} });

  useEffect(() => {
    const fetchAndSetData = async () => {
      try {
        const [psychs, risks, preselected] = await Promise.all([
          cachedPsychs(),
          cachedRisks(),
          gridState(),
        ]);
        const idx: Record<string, PsychEntry> = {};
        const mainlist: string[] = [];
        const list: { [key: string]: boolean } = {};
        for (const sub of psychs) {
          idx[sub.slug] = sub;
          mainlist.push(sub.slug);
          list[sub.slug] = preselected.includes(sub.slug);
        }
        setRisks(risks);
        setState({ checked_boxes: list });
        setPsychs(idx);
        setMainlist(mainlist);
        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching data:", error);
        setIsLoading(false);
      }
    };

    fetchAndSetData();
  }, []);

  const isChecked = (target: string) => {
    return currentState.checked_boxes[target];
  };
  const toggle = (target: string) => {
    setState((prev) => ({
      checked_boxes: {
        ...prev.checked_boxes,
        [target]: !prev.checked_boxes[target],
      },
    }));
  };

  useEffect(() => {
    if (isLoading) {
      return;
    }
    const saved: string[] = [];
    for (const [key, val] of Object.entries(currentState.checked_boxes)) {
      if (val) {
        saved.push(key);
      }
    }
    saveGridState(saved);
  }, [currentState, isLoading]);

  const { chart, grid } = useMemo(() => {
    const chart = [""];
    for (const [key, val] of Object.entries(currentState.checked_boxes)) {
      if (val) {
        chart.push(key);
      }
    }
    const grid: string[][] = [];
    for (const subcol of chart) {
      for (const subrow of chart) {
        grid.push([subcol, subrow]);
      }
    }
    return { chart, grid };
  }, [currentState.checked_boxes]);

  return (
    <SafeAreaView className="flex-1">
      <Text className="bg-rose-400 bg-orange-400 bg-amber-200 bg-cyan-100 bg-violet-400 bg-blue-300 bg-slate-300"></Text>

      <View className="flex-1 m-2">
        <ModalPicker
          modalVisible={modalVisible}
          setModalVisible={setModalVisible}
          mainlist={mainlist}
          psychs={psychs}
          isChecked={isChecked}
          toggle={toggle}
        />

        <Pressable
          className="bg-violet-400 p-2 m-2 rounded-lg"
          onPress={() => setModalVisible(true)}
        >
          <Text className="text-white font-bold text-center">Show Picker</Text>
        </Pressable>
        {!modalVisible && (
          <ScrollView className="container">
            <SectionList
              horizontal={true}
              sections={[
                {
                  title: "",
                  data: [grid],
                  renderItem: ({ item }) => (
                    <FlatList
                      key={JSON.stringify(chart)}
                      data={item}
                      numColumns={chart.length}
                      renderItem={({ item }) => (
                        <GridCell
                          item={item}
                          psychs={psychs}
                          risks={risks}
                          isLoading={isLoading}
                        />
                      )}
                      keyExtractor={(item, index) => `${item[0]}-${item[1]}-${index}`}
                    />
                  ),
                },
              ]}
              renderSectionHeader={({ section: { title } }) => (
                <Text className="text-lg font-bold">{title}</Text>
              )}
              keyExtractor={(_, index) => index.toString()}
            />

            <KeySection />
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
};

export default App;
