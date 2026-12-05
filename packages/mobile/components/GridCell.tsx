import { LowConfidenceIcon, RiskIcon } from "@/components/RiskIcon";
import { type PsychEntry } from "@/lib/types";
import { Link } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { confidence, risk, RISK_INFO, risk_to_bg } from "shared";

export const HEAD_WIDTH = 96;
export const HEAD_HEIGHT = 64;
export const CELL_SIZE = 60;

interface GridCellProps {
  item: string[];
  index: number;
  columns: number;
  psychs: Record<string, PsychEntry>;
  risks: any;
  isLoading: boolean;
}

const GridCell = React.memo(function GridCell({ item, index, columns, psychs, risks, isLoading }: GridCellProps) {
  const [x, y] = [...item].sort();
  const row = Math.floor(index / columns);
  const col = index % columns;
  const size = {
    width: col === 0 ? HEAD_WIDTH : CELL_SIZE,
    height: row === 0 ? HEAD_HEIGHT : CELL_SIZE,
  };
  const border = "border-r border-b border-slate-400 dark:border-slate-600";

  if (x === "" && y === "") {
    return (
      <View style={size} className={`${border} items-center justify-center bg-white dark:bg-slate-900`}>
        <Text className="text-xs text-gray-600 dark:text-slate-400">Grid</Text>
      </View>
    );
  }

  if (x === "") {
    return (
      <Link href={{ pathname: "/details/[slug]", params: { slug: y } }} asChild>
        <Pressable style={size} className={`${border} justify-center bg-white p-1 dark:bg-slate-900`}>
          <Text
            numberOfLines={4}
            className={`text-[11px] font-medium leading-tight text-black underline dark:text-slate-100 ${col === 0 ? "" : "text-center"}`}
          >
            {psychs[y]?.data?.title}
          </Text>
        </Pressable>
      </Link>
    );
  }

  if (x === y) {
    return (
      <View style={size} className={`${border} items-center justify-center bg-white dark:bg-slate-900`}>
        <Text className="text-gray-400 dark:text-slate-500">—</Text>
      </View>
    );
  }

  const r = isLoading ? "unknown" : risk([x, y], risks);
  const low = !isLoading && confidence([x, y], risks) === "Low confidence";
  const name = `${psychs[x]?.data?.title} + ${psychs[y]?.data?.title}`;
  const label = `${name}: ${RISK_INFO[r]?.label ?? "Not yet rated"}${low ? ", low confidence" : ""}`;

  return (
    <Link href={{ pathname: "/combos/[combo]", params: { combo: `${x}|${y}` } }} asChild>
      <Pressable
        style={size}
        accessibilityLabel={label}
        className={`${border} flex-row items-center justify-center gap-0.5 ${risk_to_bg(r)}`}
      >
        <RiskIcon risk={r} size={22} />
        {low && <LowConfidenceIcon size={16} />}
      </Pressable>
    </Link>
  );
});

export default GridCell;
