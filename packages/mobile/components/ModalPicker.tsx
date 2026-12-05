import CategoryFilter from "@/components/CategoryFilter";
import { type Filter } from "@/lib/fetchData";
import { type PsychEntry } from "@/lib/types";
import React from "react";
import { FlatList, Modal, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ModalPickerProps = {
  modalVisible: boolean;
  setModalVisible: (visible: boolean) => void;
  mainlist: string[];
  psychs: Record<string, PsychEntry>;
  isChecked: (target: string) => boolean;
  toggle: (target: string) => void;
  filter: Filter;
  setFilter: (filter: Filter) => void;
  reset: () => void;
  isDefault: boolean;
};

const ModalPicker = ({
  modalVisible,
  setModalVisible,
  mainlist,
  psychs,
  isChecked,
  toggle,
  filter,
  setFilter,
  reset,
  isDefault,
}: ModalPickerProps) => {
  const shown = mainlist.filter(
    (slug) => filter === "all" || psychs[slug]?.data?.category === filter || isChecked(slug),
  );
  return (
    <Modal
      animationType="slide"
      transparent={false}
      visible={modalVisible}
      onRequestClose={() => setModalVisible(false)}
    >
      <SafeAreaView className="flex-1 bg-white dark:bg-slate-950">
        <Pressable accessibilityRole="button" className="m-2 rounded-lg bg-violet-500 p-2" onPress={() => setModalVisible(false)}>
          <Text className="text-center font-bold text-white">Hide Picker</Text>
        </Pressable>
        <View className="mx-2 mb-2 flex-row flex-wrap items-center justify-between gap-2">
          <CategoryFilter value={filter} onChange={setFilter} />
          <Pressable
            accessibilityRole="button"
            onPress={reset}
            disabled={isDefault}
            className={`rounded-lg border border-gray-400 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-800 ${isDefault ? "opacity-50" : ""}`}
          >
            <Text className="text-sm font-medium text-gray-900 dark:text-slate-100">Reset grid</Text>
          </Pressable>
        </View>
        <FlatList
          data={shown}
          numColumns={3}
          contentContainerClassName="px-1 pb-6"
          renderItem={({ item }) => {
            const on = isChecked(item);
            return (
              <Pressable
                className="w-1/3 p-1"
                onPressIn={() => toggle(item)}
                unstable_pressDelay={50}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
              >
                <View
                  className={`min-h-12 justify-center rounded-lg border-2 p-2 ${
                    on
                      ? "border-blue-600 bg-gray-700 dark:border-blue-400 dark:bg-blue-950"
                      : "border-gray-300 bg-white dark:border-slate-600 dark:bg-slate-800"
                  }`}
                >
                  <Text className={`text-sm font-semibold ${on ? "text-white" : "text-gray-900 dark:text-slate-100"}`}>
                    {psychs[item]?.data?.title}
                  </Text>
                </View>
              </Pressable>
            );
          }}
          keyExtractor={(item) => item}
        />
      </SafeAreaView>
    </Modal>
  );
};

export default ModalPicker;
