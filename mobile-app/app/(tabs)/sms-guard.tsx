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
import { ShieldCheck, ShieldAlert, AlertTriangle } from "lucide-react-native";
import { TOKENS } from "../../src/theme/tokens";
import { useMobileStore } from "../../src/state/mobile-store";
import { inspectSmsForPhishing } from "../../src/lib/dz-validators";

export default function SmsGuardScreen() {
  const { palette, personalStamp } = useMobileStore();
  const [smsText, setSmsText] = useState(
    `بريد الجزائر: رمز تأكيد الدفع هو 841920 لمبلغ 3600.00 د.ج. الختم السري: [${personalStamp}]`
  );

  const result = inspectSmsForPhishing(smsText, personalStamp);

  const colorByVerdict =
    result.verdict === "authentic"
      ? TOKENS.colors.success
      : result.verdict === "phishing"
        ? TOKENS.colors.danger
        : TOKENS.colors.secondaryCyan;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={[styles.heading, { color: palette.ink }]}>كاشف رسائل التصيد والروابط</Text>
        <Text style={[styles.sub, { color: palette.muted }]}>
          الصق أي رسالة SMS أو رابط مشبوه للتحقق الفوري من شرعيته وختمك السري
        </Text>

        <View style={styles.presetsRow}>
          <Pressable
            onPress={() =>
              setSmsText(
                `بريد الجزائر: رمز تأكيد الدفع هو 841920 لمبلغ 3600.00 د.ج. الختم السري: [${personalStamp}]`
              )
            }
            style={[styles.presetBtn, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <Text style={[styles.presetText, { color: TOKENS.colors.primaryBright }]}>
              تجربة رسالة شرعية
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              setSmsText(
                "تنبيه هام: تم تجميد بطاقتك الذهبية! حدّث بياناتك وأدخل رمز CVV فوراً عبر https://baridimob-secure-dz.com"
              )
            }
            style={[styles.presetBtn, { borderColor: palette.border, backgroundColor: palette.surface }]}
          >
            <Text style={[styles.presetText, { color: TOKENS.colors.danger }]}>
              تجربة رسالة احتيال
            </Text>
          </Pressable>
        </View>

        <TextInput
          multiline
          numberOfLines={4}
          value={smsText}
          onChangeText={setSmsText}
          style={[
            styles.inputArea,
            {
              backgroundColor: palette.surface,
              color: palette.ink,
              borderColor: palette.border,
            },
          ]}
        />

        <View
          style={[
            styles.resultBox,
            { backgroundColor: palette.surface, borderColor: colorByVerdict },
          ]}
        >
          <View style={styles.resultHeader}>
            {result.verdict === "authentic" ? (
              <ShieldCheck color={colorByVerdict} size={22} />
            ) : result.verdict === "phishing" ? (
              <ShieldAlert color={colorByVerdict} size={22} />
            ) : (
              <AlertTriangle color={colorByVerdict} size={22} />
            )}
            <Text style={[styles.resultTitle, { color: colorByVerdict }]}>
              {result.headlineAr}
            </Text>
          </View>

          {result.reasonsAr.map((reason, idx) => (
            <Text key={idx} style={[styles.reasonLine, { color: palette.ink }]}>
              • {reason}
            </Text>
          ))}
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
  presetsRow: { flexDirection: "row-reverse", gap: 10 },
  presetBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  presetText: { fontSize: 13, fontWeight: "700" },
  inputArea: {
    minHeight: 115,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    fontSize: 14,
    textAlign: "right",
    textAlignVertical: "top",
  },
  resultBox: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 18,
    gap: 10,
  },
  resultHeader: { flexDirection: "row-reverse", alignItems: "center", gap: 10 },
  resultTitle: { fontSize: 16, fontWeight: "800", flex: 1, textAlign: "right" },
  reasonLine: { fontSize: 14, lineHeight: 22, textAlign: "right" },
});
