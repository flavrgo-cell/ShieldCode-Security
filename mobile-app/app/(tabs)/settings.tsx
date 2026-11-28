import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Moon, Sun, PhoneCall, KeyRound, CheckCircle2 } from "lucide-react-native";
import { TOKENS } from "../../src/theme/tokens";
import { useMobileStore } from "../../src/state/mobile-store";

export default function SettingsScreen() {
  const router = useRouter();
  const {
    isDark,
    toggleTheme,
    palette,
    phoneE164,
    personalStamp,
    setPersonalStamp,
  } = useMobileStore();
  const [draftStamp, setDraftStamp] = useState(personalStamp);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSaveStamp = () => {
    const cleaned = draftStamp.trim();
    if (cleaned.length < 4) return;
    setPersonalStamp(cleaned);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: palette.ink }]}>الهوية وإعدادات الحماية</Text>
        <Text style={[styles.sub, { color: palette.muted }]}>
          متوافق مع القانون الجزائري 18-07 لحماية المعطيات الشخصية
        </Text>

        {/* Verified +213 Identity */}
        <View
          style={[
            styles.panel,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={{ alignItems: "flex-end", flex: 1 }}>
              <Text style={[styles.panelTitle, { color: palette.ink }]}>
                رقم الهاتف الجزائري الموثّق
              </Text>
              <Text style={[styles.phoneText, { color: TOKENS.colors.primaryBright }]}>
                {phoneE164}
              </Text>
            </View>
            <PhoneCall color={TOKENS.colors.primaryBright} size={20} />
          </View>

          <Pressable
            onPress={() => router.push("/auth")}
            style={[styles.secondaryBtn, { borderColor: palette.border }]}
          >
            <Text style={[styles.secondaryBtnText, { color: palette.ink }]}>
              تغيير الرقم أو اختبار مصادقة OTP (+213)
            </Text>
          </Pressable>
        </View>

        {/* Rotate Personal Stamp */}
        <View
          style={[
            styles.panel,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.rowBetween}>
            <Text style={[styles.panelTitle, { color: palette.ink }]}>
              تدوير ختم الأمان الشخصي
            </Text>
            <KeyRound color={TOKENS.colors.primaryBright} size={20} />
          </View>
          <Text style={[styles.hint, { color: palette.muted }]}>
            يظهر هذا الختم في كل رسالة SMS أو إشعار دفع حقيقي صادر لحسابك
          </Text>

          <TextInput
            value={draftStamp}
            onChangeText={setDraftStamp}
            style={[
              styles.input,
              {
                backgroundColor: palette.elevated,
                color: palette.ink,
                borderColor: palette.border,
              },
            ]}
          />

          <Pressable
            onPress={handleSaveStamp}
            style={[styles.primaryBtn, { backgroundColor: TOKENS.colors.primary }]}
          >
            <Text style={styles.primaryBtnText}>حفظ وتشفير الختم الجديد</Text>
          </Pressable>

          {savedNotice && (
            <View style={styles.savedRow}>
              <CheckCircle2 color={TOKENS.colors.success} size={16} />
              <Text style={[styles.savedText, { color: TOKENS.colors.success }]}>
                تم تحديث ختم الحماية بنجاح
              </Text>
            </View>
          )}
        </View>

        {/* Theme Switcher */}
        <Pressable
          onPress={toggleTheme}
          style={[
            styles.themeBtn,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          {isDark ? (
            <Sun color={TOKENS.colors.primaryBright} size={18} />
          ) : (
            <Moon color={TOKENS.colors.primary} size={18} />
          )}
          <Text style={[styles.secondaryBtnText, { color: palette.ink }]}>
            {isDark ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي"}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 20, gap: 16 },
  heading: { fontSize: 24, fontWeight: "800", textAlign: "right" },
  sub: { fontSize: 14, textAlign: "right" },
  panel: { borderRadius: 20, borderWidth: 1, padding: 18, gap: 12 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  panelTitle: { fontSize: 16, fontWeight: "800", textAlign: "right" },
  phoneText: { fontSize: 16, fontWeight: "800", marginTop: 4, fontVariant: ["tabular-nums"] },
  hint: { fontSize: 13, textAlign: "right" },
  input: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    fontWeight: "700",
    textAlign: "right",
  },
  primaryBtn: {
    height: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  secondaryBtn: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: { fontSize: 14, fontWeight: "700" },
  savedRow: { flexDirection: "row-reverse", alignItems: "center", gap: 6 },
  savedText: { fontSize: 13, fontWeight: "700" },
  themeBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
});
