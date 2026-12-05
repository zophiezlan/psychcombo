import { LowConfidenceIcon, RiskIcon } from "@/components/RiskIcon";
import { useInk } from "@/lib/theme";
import React from "react";
import { Text, View } from "react-native";
import { RISK_CODES, RISK_INFO, risk_to_bg } from "shared";

const CODES = [...RISK_CODES, "unknown"];

export const RiskKey = React.memo(function RiskKey() {
  const { text } = useInk();
  return (
    <View className="my-2 flex-row flex-wrap gap-2" accessibilityLabel="Risk colour key">
      {CODES.map((code) => (
        <View key={code} className={`flex-row items-center gap-1.5 rounded-md px-2.5 py-1 ${risk_to_bg(code)}`}>
          <RiskIcon risk={code} size={16} />
          <Text className="text-sm font-medium text-black">{RISK_INFO[code].label}</Text>
        </View>
      ))}
      <View className="flex-row items-center gap-1.5 px-1 py-1">
        <LowConfidenceIcon size={18} color={text} />
        <Text className="text-sm font-medium text-gray-900 dark:text-slate-100">Low confidence in the rating</Text>
      </View>
    </View>
  );
});

const KeySection = React.memo(function KeySection() {
  return (
    <View className="m-1">
      <View className="my-3 rounded-lg bg-gray-50 p-3 dark:bg-slate-800">
        <Text className="text-lg font-bold text-gray-900 dark:text-slate-100">Key</Text>
        <Text className="text-gray-800 dark:text-slate-200">Risk = danger or hazard</Text>
        <Text className="text-gray-800 dark:text-slate-200">Synergy = increased effects, or new effects</Text>
        <Text className="text-gray-800 dark:text-slate-200">Decrease = reduced effects</Text>
      </View>
      <Text className="text-xl font-bold text-gray-900 dark:text-slate-100">Psychoactive Combination Matrix</Text>
      <Text className="mt-2 font-bold text-gray-900 dark:text-slate-100">What this chart tells you</Text>
      <Text className="mb-3 text-gray-500 dark:text-slate-400">How risky it is when you combine two psychoactives.</Text>
      <Text className="font-bold text-gray-900 dark:text-slate-100">How this chart works</Text>
      <Text className="text-gray-500 dark:text-slate-400">
        The coloured square where two psychoactives intersect on the grid is coded to show their combination risk.
        Each square also shows the risk&apos;s icon.
      </Text>
      <Text className="mt-2 text-gray-500 dark:text-slate-400">
        Choose psychoactives with the picker to show them on the grid, or tap psychoactives or combinations in the
        chart to learn more.
      </Text>
    </View>
  );
});

export default KeySection;
