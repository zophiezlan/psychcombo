import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack } from "expo-router/stack";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import * as ScreenOrientation from "expo-screen-orientation";
import { Platform, useColorScheme } from "react-native";
import * as Device from "expo-device";
import { colorScheme } from "nativewind";
import React, { useEffect } from "react";

import "@/global.css";

async function unlockOrientationForTablets() {
  const deviceType = await Device.getDeviceTypeAsync();
  if (deviceType === Device.DeviceType.TABLET) {
    await ScreenOrientation.unlockAsync();
  }
}

export default function Layout() {
  const headerShown = Platform.OS !== "android";
  const scheme = useColorScheme();
  useEffect(() => {
    unlockOrientationForTablets();
  }, []);
  useEffect(() => {
    if (Platform.OS === "web") colorScheme.set(scheme === "dark" ? "dark" : "light");
  }, [scheme]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={scheme === "dark" ? DarkTheme : DefaultTheme}>
        <Stack
          screenOptions={{
            headerShown: headerShown,
          }}
        >
          <Stack.Screen
            name="(tabs)"
            options={{ headerShown: false, title: "Info" }}
          />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
