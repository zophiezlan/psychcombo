import { useColorScheme } from "react-native";

export function useInk() {
  const dark = useColorScheme() === "dark";
  return {
    dark,
    text: dark ? "#f1f5f9" : "#0f172a",
    muted: dark ? "#94a3b8" : "#475569",
  };
}
