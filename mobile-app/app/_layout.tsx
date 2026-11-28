import React, { useEffect } from "react";
import { I18nManager } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { MobileStoreProvider, useMobileStore } from "../src/state/mobile-store";

function RootNavigator() {
  const { isDark, palette } = useMobileStore();

  useEffect(() => {
    I18nManager.allowRTL(true);
  }, []);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: palette.canvas },
        }}
      >
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth" options={{ presentation: "modal" }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MobileStoreProvider>
        <RootNavigator />
      </MobileStoreProvider>
    </SafeAreaProvider>
  );
}
