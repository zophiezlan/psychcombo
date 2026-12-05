import Entypo from "@expo/vector-icons/Entypo";
import FontAwesome5 from "@expo/vector-icons/FontAwesome5";
import { Tabs } from "expo-router";
import { Platform, useColorScheme } from "react-native";

export default function TabLayout() {
  const headerShown = Platform.OS !== "android";
  const iconColor = useColorScheme() === "dark" ? "#f1f5f9" : "black";
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: "#7c3aed" }}>
      <Tabs.Screen
        name="index"
        options={{
          title: "Grid",
          tabBarIcon: () => <Entypo name="grid" size={24} color={iconColor} />,
          headerShown: headerShown,
        }}
      />
      <Tabs.Screen
        name="(psych)/index"
        options={{
          title: "Info",
          tabBarIcon: () => (
            <FontAwesome5 name="book-medical" size={24} color={iconColor} />
          ),
          headerShown: headerShown,
        }}
      />
    </Tabs>
  );
}
