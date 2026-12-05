import { type Filter } from "@/lib/fetchData";
import React from "react";
import { Pressable, Text, View } from "react-native";

const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["compound", "Compounds"],
  ["natural", "Natural sources"],
];

type Props = {
  value: Filter;
  onChange: (filter: Filter) => void;
  counts?: Record<Filter, number>;
};

export default function CategoryFilter({ value, onChange, counts }: Props) {
  return (
    <View
      accessibilityRole="radiogroup"
      className="flex-row self-start overflow-hidden rounded-lg border border-gray-400 dark:border-slate-600"
    >
      {FILTERS.map(([key, label], i) => {
        const on = value === key;
        return (
          <Pressable
            key={key}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(key)}
            className={`px-3 py-2 ${i < FILTERS.length - 1 ? "border-r border-gray-400 dark:border-slate-600" : ""} ${
              on ? "bg-gray-700 dark:bg-slate-200" : "bg-white dark:bg-slate-800"
            }`}
          >
            <Text className={`text-sm font-medium ${on ? "text-white dark:text-slate-900" : "text-gray-900 dark:text-slate-100"}`}>
              {label}
              {counts ? ` (${counts[key]})` : ""}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
