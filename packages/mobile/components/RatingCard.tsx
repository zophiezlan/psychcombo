import { LowConfidenceIcon, RiskIcon } from "@/components/RiskIcon";
import { useInk } from "@/lib/theme";
import React from "react";
import { Text, View } from "react-native";
import { CONFIDENCE_INFO, RISK_INFO, risk_to_bg } from "shared";

export default function RatingCard({ risk, conf }: { risk: string; conf: string }) {
  const { text } = useInk();
  const rated = risk in RISK_INFO && risk !== "unknown";
  const r = RISK_INFO[rated ? risk : "unknown"];
  const c = rated ? CONFIDENCE_INFO[conf] : undefined;
  return (
    <View className="my-4 overflow-hidden rounded-xl border border-slate-300 dark:border-slate-600">
      <View className={`flex-row items-start gap-3 px-4 py-3 ${risk_to_bg(rated ? risk : "unknown")}`}>
        <View className="mt-1">
          <RiskIcon risk={rated ? risk : "unknown"} size={36} />
        </View>
        <View className="flex-1">
          <Text className="text-xs font-semibold uppercase tracking-widest text-black">Risk rating</Text>
          <Text className="text-2xl font-bold text-black">{r.label}</Text>
          <Text className="mt-1 text-base text-black">{r.text}</Text>
        </View>
      </View>
      {c && (
        <View className="flex-row items-start gap-3 border-t border-slate-300 bg-white px-4 py-3 dark:border-slate-600 dark:bg-slate-800">
          <View className="mt-1 h-8 w-9 flex-row items-end justify-center gap-1" accessible={false}>
            {[1, 2, 3].map((step) => (
              <View
                key={step}
                style={{ height: `${step * 33}%` }}
                className={`w-2 rounded-sm ${step <= c.level ? "bg-slate-800 dark:bg-slate-100" : "bg-slate-300 dark:bg-slate-600"}`}
              />
            ))}
          </View>
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Text className="font-semibold text-gray-900 dark:text-slate-100">{c.label}</Text>
              {c.level === 1 && <LowConfidenceIcon size={18} color={text} />}
            </View>
            <Text className="text-sm text-gray-700 dark:text-slate-300">{c.text}</Text>
          </View>
        </View>
      )}
    </View>
  );
}
