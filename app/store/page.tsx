import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { BiometricStoreView } from "@/components/biometric-store-view";

export const metadata = {
  title: "ShieldCode DZ • Biometric Store & Checkout",
  description:
    "Test live Edahabia and CIB e-commerce checkout protected by biometric selfie verification.",
};

export default function StorePage() {
  return (
    <PrivateRoute>
      <SaasGlassShell>
        <BiometricStoreView />
      </SaasGlassShell>
    </PrivateRoute>
  );
}
