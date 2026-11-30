import { risk, risk_to_bg } from "shared";
import { Link } from "expo-router";
import React from "react";
import { Pressable, Text, View } from "react-native";
import { type PsychEntry } from "@/lib/types";

interface GridCellProps {
  item: string[];
  psychs: Record<string, PsychEntry>;
  risks: any;
  isLoading: boolean;
}

const GridCell = React.memo(function GridCell({ item, psychs, risks, isLoading }: GridCellProps) {
  const [x, y] = [...item].sort();

  if (x === "" || x === y) {
    return (
      <View className="bg-slate-50 p-1">
        <Link
          href={{
            pathname: "/details/[slug]",
            params: { slug: y },
          }}
          asChild
        >
          <Pressable className="w-24">
            <Text className="text-slate-800">{psychs[y]?.data?.title}</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const classes = isLoading ? "p-1" : `${risk_to_bg(risk([x, y], risks))} p-1`;

  return (
    <View className={classes}>
      <Link
        href={{
          pathname: "/combos/[combo]",
          params: { combo: `${x}|${y}` },
        }}
        asChild
      >
        <Pressable className="w-24">
          <Text className="text-slate-800">
            {psychs[x]?.data?.title} + {psychs[y]?.data?.title}
          </Text>
        </Pressable>
      </Link>
    </View>
  );
});

export default GridCell;
