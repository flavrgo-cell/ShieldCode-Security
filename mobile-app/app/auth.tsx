import React, { useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Smartphone, ShieldCheck } from "lucide-react-native";
import { TOKENS } from "../src/theme/tokens";
import { useMobileStore } from "../src/state/mobile-store";
import { formatDzMobileE164 } from "../src/lib/dz-validators";
import { confirmMobileOtp, requestMobileOtp } from "../src/lib/api";

export default function DzPhoneAuthScreen() {
  const router = useRouter();
  const { palette, setPhoneE164 } = useMobileStore();
  const [phoneRaw, setPhoneRaw] = useState("0550123456");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [targetE164, setTargetE164] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sandboxHint, setSandboxHint] = useState<string | null>(null);

  const parsed = formatDzMobileE164(phoneRaw);

  const handleSendOtp = async () => {
    setErrorMsg(null);
    const res = await requestMobileOtp(phoneRaw);
    if (!res.ok) {
      setErrorMsg(res.errorAr);
      return;
    }
    setTargetE164(res.phoneE164);
    if (res.sandbox) {
      setSandboxHint(`وضع الاختبار المحلي مفعّل — الرمز التجريبي: ${res.sandboxOtp}`);
    }
    setStep("otp");
  };

  const handleVerifyOtp = async () => {
    setErrorMsg(null);
    const res = await confirmMobileOtp(targetE164, otp.trim());
    if (!res.ok) {
      setErrorMsg(res.errorAr);
      return;
    }
    setPhoneE164(targetE164);
    router.back();
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: palette.canvas }]}>
      <View style={styles.container}>
        <View style={styles.iconCircle}>
          <Smartphone color={TOKENS.colors.primaryBright} size={26} />
        </View>

        <Text style={[styles.heading, { color: palette.ink }]}>
          {step === "phone" ? "توثيق رقم الهاتف (+213)" : "إدخال رمز التحقق OTP"}
        </Text>
        <Text style={[styles.sub, { color: palette.muted }]}>
          {step === "phone"
            ? "يدعم شبكات موبيليس (06)، جيزي (07)، وأوريدو (05) وفق النمط الهجين للقانون 18-07"
            : `أدخل الرمز المكون من 6 أرقام المرسل إلى ${targetE164}`}
        </Text>

        {step === "phone" ? (
          <>
            <TextInput
              value={phoneRaw}
              onChangeText={setPhoneRaw}
              keyboardType="phone-pad"
              placeholder="0550123456"
              placeholderTextColor={palette.muted}
              style={[
                styles.input,
                {
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                },
              ]}
            />
            {parsed.valid && (
              <Text style={[styles.operatorTag, { color: TOKENS.colors.primaryBright }]}>
                الشبكة المكتشفة: {parsed.operator} • {parsed.e164}
              </Text>
            )}
            <Pressable
              onPress={handleSendOtp}
              style={[styles.primaryBtn, { backgroundColor: TOKENS.colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>إرسال رمز التحقق عبر SMS</Text>
            </Pressable>
          </>
        ) : (
          <>
            {sandboxHint && (
              <View style={styles.sandboxBanner}>
                <ShieldCheck color={TOKENS.colors.primaryBright} size={16} />
                <Text style={[styles.sandboxText, { color: TOKENS.colors.primaryBright }]}>
                  {sandboxHint}
                </Text>
              </View>
            )}
            <TextInput
              value={otp}
              onChangeText={setOtp}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
              placeholderTextColor={palette.muted}
              style={[
                styles.input,
                {
                  backgroundColor: palette.surface,
                  color: palette.ink,
                  borderColor: palette.border,
                },
              ]}
            />
            <Pressable
              onPress={handleVerifyOtp}
              style={[styles.primaryBtn, { backgroundColor: TOKENS.colors.primary }]}
            >
              <Text style={styles.primaryBtnText}>تأكيد الرمز وتفعيل الجلسة</Text>
            </Pressable>
          </>
        )}

        {errorMsg && <Text style={styles.errText}>{errorMsg}</Text>}

        <Pressable onPress={() => router.back()} style={styles.cancelBtn}>
          <Text style={[styles.cancelText, { color: palette.muted }]}>رجوع</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1, padding: 24, justifyContent: "center", gap: 14 },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "rgba(13, 148, 136, 0.14)",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "flex-end",
  },
  heading: { fontSize: 24, fontWeight: "800", textAlign: "right" },
  sub: { fontSize: 14, lineHeight: 22, textAlign: "right" },
  input: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
    textAlign: "left",
  },
  operatorTag: { fontSize: 13, fontWeight: "700", textAlign: "right" },
  sandboxBanner: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "rgba(13, 148, 136, 0.12)",
  },
  sandboxText: { fontSize: 13, fontWeight: "700", flex: 1, textAlign: "right" },
  primaryBtn: {
    height: 50,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#ffffff", fontSize: 15, fontWeight: "800" },
  errText: { color: "#e11d48", fontSize: 13, fontWeight: "700", textAlign: "right" },
  cancelBtn: { alignItems: "center", paddingVertical: 10 },
  cancelText: { fontSize: 14, fontWeight: "700" },
});
