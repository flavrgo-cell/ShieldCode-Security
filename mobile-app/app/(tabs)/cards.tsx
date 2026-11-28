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
import * as Haptics from "expo-haptics";
import { Lock, Unlock, CheckCircle2, AlertTriangle, CreditCard } from "lucide-react-native";
import { TOKENS } from "../../src/theme/tokens";
import { useMobileStore } from "../../src/state/mobile-store";
import { validateAlgerianRipOrRib } from "../../src/lib/dz-validators";

export default function CardsVaultScreen() {
  const { palette, cardFrozen, toggleCardFrozen } = useMobileStore();
  const [ripInput, setRipInput] = useState("00799999002481930501");
  const ripCheck = validateAlgerianRipOrRib(ripInput);

  const handleToggleFreeze = async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    toggleCardFrozen();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: palette.ink }]}>الخزنة والبطاقة الذهبية</Text>
        <Text style={[styles.sub, { color: palette.muted }]}>
          حماية بالفهرسة العمياء HMAC-SHA256 دون حفظ الرقم السري أو CVV2
        </Text>

        {/* Edahabia Card Surface — Gold (#d97706) strictly reserved here per DESIGN.md */}
        <View
          style={[
            styles.edahabiaCard,
            { opacity: cardFrozen ? 0.62 : 1 },
          ]}
        >
          <View style={styles.cardTopRow}>
            <View style={styles.binBadge}>
              <CreditCard color={TOKENS.colors.edahabiaGold} size={15} />
              <Text style={styles.binText}>EDAHABIA • BIN 6280</Text>
            </View>
            <Text style={styles.posteTitle}>بريد الجزائر</Text>
          </View>

          <Text style={styles.panText}>6280  7419  ••••  4829</Text>

          <View style={styles.cardBottomRow}>
            <View>
              <Text style={styles.cardMetaLabel}>الصلاحية</Text>
              <Text style={styles.cardMetaValue}>09/28</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.cardMetaLabel}>حامل البطاقة</Text>
              <Text style={styles.cardMetaValue}>BACHIR EL IBRAHIMI</Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={handleToggleFreeze}
          style={[
            styles.freezeBtn,
            {
              backgroundColor: cardFrozen ? TOKENS.colors.primary : palette.surface,
              borderColor: cardFrozen ? TOKENS.colors.primary : palette.border,
            },
          ]}
        >
          {cardFrozen ? (
            <Unlock color="#ffffff" size={18} />
          ) : (
            <Lock color={TOKENS.colors.danger} size={18} />
          )}
          <Text
            style={[
              styles.freezeText,
              { color: cardFrozen ? "#ffffff" : palette.ink },
            ]}
          >
            {cardFrozen
              ? "البطاقة مجمّدة مؤقتاً — اضغط لإعادة التفعيل"
              : "تجميد فوري للبطاقة عبر الإنترنت"}
          </Text>
        </Pressable>

        {/* 20-digit RIP / RIB Modulo-97 Validator */}
        <View
          style={[
            styles.validatorBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text style={[styles.boxTitle, { color: palette.ink }]}>
            فاحص الحسابات البريدية والبنكية (RIP / RIB)
          </Text>
          <Text style={[styles.boxHint, { color: palette.muted }]}>
            يتحقق محلياً من خوارزمية Modulo-97 على 20 رقماً قبل أي تحويل
          </Text>

          <TextInput
            value={ripInput}
            onChangeText={setRipInput}
            keyboardType="number-pad"
            maxLength={20}
            placeholder="00799999000000000000"
            placeholderTextColor={palette.muted}
            style={[
              styles.ripInput,
              {
                backgroundColor: palette.elevated,
                color: palette.ink,
                borderColor: palette.border,
              },
            ]}
          />

          <View style={styles.verdictRow}>
            {ripCheck.valid ? (
              <CheckCircle2 color={TOKENS.colors.success} size={18} />
            ) : (
              <AlertTriangle color={TOKENS.colors.danger} size={18} />
            )}
            <Text
              style={[
                styles.verdictText,
                { color: ripCheck.valid ? TOKENS.colors.success : TOKENS.colors.danger },
              ]}
            >
              {ripCheck.valid
                ? `صحيح • ${ripCheck.kind} (مفتاح ${ripCheck.expectedKey})`
                : ripCheck.errorAr}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 20, gap: 16 },
  heading: { fontSize: 24, fontWeight: "800", textAlign: "right" },
  sub: { fontSize: 14, textAlign: "right" },
  edahabiaCard: {
    borderRadius: 22,
    padding: 22,
    backgroundColor: "#17140a",
    borderWidth: 1.5,
    borderColor: TOKENS.colors.edahabiaGold,
    gap: 20,
  },
  cardTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  binBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(217, 119, 6, 0.16)",
  },
  binText: { color: "#fbbf24", fontSize: 12, fontWeight: "800" },
  posteTitle: { color: "#fef3c7", fontSize: 16, fontWeight: "800" },
  panText: {
    color: "#fef3c7",
    fontSize: 21,
    fontWeight: "800",
    letterSpacing: 1.5,
    fontVariant: ["tabular-nums"],
  },
  cardBottomRow: { flexDirection: "row", justifyContent: "space-between" },
  cardMetaLabel: { color: "#d6c79c", fontSize: 11, fontWeight: "600" },
  cardMetaValue: { color: "#ffffff", fontSize: 13, fontWeight: "700", marginTop: 2 },
  freezeBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  freezeText: { fontSize: 14, fontWeight: "700" },
  validatorBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 10,
    marginTop: 4,
  },
  boxTitle: { fontSize: 16, fontWeight: "800", textAlign: "right" },
  boxHint: { fontSize: 13, textAlign: "right" },
  ripInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: "700",
    fontVariant: ["tabular-nums"],
    textAlign: "left",
  },
  verdictRow: { flexDirection: "row-reverse", alignItems: "center", gap: 8, marginTop: 4 },
  verdictText: { fontSize: 13, fontWeight: "700", flex: 1, textAlign: "right" },
});
