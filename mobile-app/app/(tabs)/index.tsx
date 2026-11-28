import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as LocalAuthentication from "expo-local-authentication";
import * as Haptics from "expo-haptics";
import {
  ShieldCheck,
  ShieldAlert,
  Fingerprint,
  CheckCircle2,
  XCircle,
} from "lucide-react-native";
import { TOKENS } from "../../src/theme/tokens";
import { useMobileStore } from "../../src/state/mobile-store";
import { formatDzd } from "../../src/lib/dz-validators";
import { submitTransactionDecision } from "../../src/lib/api";

export default function ShieldHomeScreen() {
  const { palette, personalStamp, cardFrozen, requests, decideRequest } = useMobileStore();
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleBiometricAction = async (
    id: string,
    token: string,
    action: "approve" | "reject"
  ) => {
    if (action === "approve" && cardFrozen) {
      Alert.alert("البطاقة مجمّدة", "قم بإلغاء تجميد البطاقة الذهبية من تبويب بطاقاتي أولاً.");
      return;
    }

    setBusyId(id);
    try {
      if (action === "approve") {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        if (hasHardware) {
          const auth = await LocalAuthentication.authenticateAsync({
            promptMessage: "تأكيد عملية الدفع ببصمة الوجه أو الإصبع",
            cancelLabel: "إلغاء",
          });
          if (!auth.success) {
            setBusyId(null);
            return;
          }
        }
      }

      await submitTransactionDecision(token, action);
      await Haptics.notificationAsync(
        action === "approve"
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      );
      decideRequest(id, action === "approve" ? "approved" : "rejected");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.heading, { color: palette.ink }]}>درع التصديق الفوري</Text>
            <Text style={[styles.sub, { color: palette.muted }]}>
              تحقق من ختمك السري قبل تمرير أي عملية خصم
            </Text>
          </View>
        </View>

        {/* Active Personal Stamp Banner */}
        <View
          style={[
            styles.stampBox,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.stampRow}>
            <ShieldCheck color={TOKENS.colors.primaryBright} size={22} />
            <View style={styles.stampTextWrap}>
              <Text style={[styles.stampLabel, { color: palette.muted }]}>
                ختم الأمان الشخصي المعتمد لديك
              </Text>
              <Text style={[styles.stampValue, { color: TOKENS.colors.primaryBright }]}>
                [{personalStamp}]
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: palette.ink }]}>
          طلبات الدفع الواردة ({requests.filter((r) => r.status === "pending").length})
        </Text>

        {requests.map((req) => (
          <View
            key={req.id}
            style={[
              styles.txSurface,
              {
                backgroundColor: palette.surface,
                borderColor: req.stampMatches ? palette.border : TOKENS.colors.danger,
              },
            ]}
          >
            <View style={styles.txTopRow}>
              <Text style={[styles.txMerchant, { color: palette.ink }]}>{req.merchantAr}</Text>
              <Text style={[styles.txTime, { color: palette.muted }]}>{req.timestampAr}</Text>
            </View>
            <Text style={[styles.txCategory, { color: palette.muted }]}>{req.categoryAr}</Text>

            <Text style={[styles.txAmount, { color: palette.ink }]}>
              {formatDzd(req.amountDzd)}
            </Text>
            <Text style={[styles.txCard, { color: palette.muted }]}>{req.cardMasked}</Text>

            <View
              style={[
                styles.stampCheckPill,
                {
                  backgroundColor: req.stampMatches
                    ? "rgba(5, 150, 105, 0.12)"
                    : "rgba(225, 29, 72, 0.12)",
                },
              ]}
            >
              {req.stampMatches ? (
                <ShieldCheck color={TOKENS.colors.success} size={16} />
              ) : (
                <ShieldAlert color={TOKENS.colors.danger} size={16} />
              )}
              <Text
                style={[
                  styles.stampCheckText,
                  {
                    color: req.stampMatches
                      ? TOKENS.colors.success
                      : TOKENS.colors.danger,
                  },
                ]}
              >
                {req.stampMatches
                  ? `الختم مطابق: [${req.stampShown}]`
                  : "تحذير: طلب بدون ختمك السري — غالباً محاولة تصيد!"}
              </Text>
            </View>

            {req.status === "pending" ? (
              <View style={styles.actionsRow}>
                <Pressable
                  disabled={busyId === req.id}
                  onPress={() => handleBiometricAction(req.id, req.token, "reject")}
                  style={[styles.rejectBtn, { borderColor: TOKENS.colors.danger }]}
                >
                  <XCircle color={TOKENS.colors.danger} size={16} />
                  <Text style={[styles.rejectText, { color: TOKENS.colors.danger }]}>
                    رفض وحظر
                  </Text>
                </Pressable>

                <Pressable
                  disabled={busyId === req.id}
                  onPress={() => handleBiometricAction(req.id, req.token, "approve")}
                  style={[
                    styles.approveBtn,
                    { backgroundColor: TOKENS.colors.primary },
                  ]}
                >
                  <Fingerprint color="#ffffff" size={16} />
                  <Text style={styles.approveText}>تأكيد بالبصمة</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.resolvedRow}>
                {req.status === "approved" ? (
                  <CheckCircle2 color={TOKENS.colors.success} size={18} />
                ) : (
                  <XCircle color={TOKENS.colors.danger} size={18} />
                )}
                <Text
                  style={[
                    styles.resolvedText,
                    {
                      color:
                        req.status === "approved"
                          ? TOKENS.colors.success
                          : TOKENS.colors.danger,
                    },
                  ]}
                >
                  {req.status === "approved"
                    ? "تم التصديق البيومتري وتمرير الدفعة"
                    : "تم رفض العملية وحظر المصدر"}
                </Text>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { padding: 20, gap: 16 },
  headerRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  heading: { fontSize: 24, fontWeight: "800", textAlign: "right" },
  sub: { fontSize: 14, marginTop: 4, textAlign: "right" },
  stampBox: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
  },
  stampRow: { flexDirection: "row-reverse", alignItems: "center", gap: 12 },
  stampTextWrap: { flex: 1, alignItems: "flex-end" },
  stampLabel: { fontSize: 12, fontWeight: "600" },
  stampValue: { fontSize: 18, fontWeight: "800", marginTop: 2 },
  sectionTitle: { fontSize: 18, fontWeight: "800", textAlign: "right", marginTop: 8 },
  txSurface: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
    gap: 8,
  },
  txTopRow: { flexDirection: "row-reverse", justifyContent: "space-between", alignItems: "center" },
  txMerchant: { fontSize: 16, fontWeight: "800", textAlign: "right", flex: 1 },
  txTime: { fontSize: 12, fontWeight: "600" },
  txCategory: { fontSize: 13, textAlign: "right" },
  txAmount: {
    fontSize: 26,
    fontWeight: "800",
    textAlign: "right",
    fontVariant: ["tabular-nums"],
    marginTop: 4,
  },
  txCard: { fontSize: 13, fontVariant: ["tabular-nums"], textAlign: "right" },
  stampCheckPill: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginTop: 4,
  },
  stampCheckText: { fontSize: 13, fontWeight: "700", flex: 1, textAlign: "right" },
  actionsRow: { flexDirection: "row-reverse", gap: 10, marginTop: 8 },
  rejectBtn: {
    flex: 1,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
  },
  rejectText: { fontSize: 14, fontWeight: "700" },
  approveBtn: {
    flex: 1.3,
    flexDirection: "row-reverse",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 46,
    borderRadius: 12,
  },
  approveText: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  resolvedRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    marginTop: 6,
  },
  resolvedText: { fontSize: 14, fontWeight: "700" },
});
