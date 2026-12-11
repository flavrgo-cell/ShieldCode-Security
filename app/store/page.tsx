import { headers } from "next/headers";
import { isInteractiveBiometricsAllowed } from "@/lib/biometrics/demo-mode";
import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { BiometricStoreView } from "@/components/biometric-store-view";

export const metadata = {
  title: "ShieldCode DZ • Biometric Store & Checkout",
  description: "Test checkout verification with live face matching before a one-time email code.",
};

export default async function StorePage() {
  const showcase = isInteractiveBiometricsAllowed((await headers()).get("host"));
  const page = <SaasGlassShell><BiometricStoreView /></SaasGlassShell>;
  return showcase ? page : <PrivateRoute>{page}</PrivateRoute>;
}
