import React from "react";
import { Tabs } from "expo-router";
import { ShieldCheck, CreditCard, ScanSearch, UserCheck } from "lucide-react-native";
import { TOKENS } from "../../src/theme/tokens";
import { useMobileStore } from "../../src/state/mobile-store";

export default function TabsLayout() {
  const { palette } = useMobileStore();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: TOKENS.colors.primaryBright,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          borderTopWidth: 1,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: "700",
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "الدرع",
          tabBarIcon: ({ color, size }) => <ShieldCheck color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          title: "بطاقاتي",
          tabBarIcon: ({ color, size }) => <CreditCard color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="sms-guard"
        options={{
          title: "كاشف التصيد",
          tabBarIcon: ({ color, size }) => <ScanSearch color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "حسابي",
          tabBarIcon: ({ color, size }) => <UserCheck color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
