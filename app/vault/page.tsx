import { headers } from "next/headers";
import { isInteractiveBiometricsAllowed } from "@/lib/biometrics/demo-mode";
import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { VaultHub } from "@/components/vault-hub";

export const metadata = {
  title: "ShieldCode DZ • Security Vault, Gmail OTP & Google 2FA",
  description:
    "Configure real Gmail OTP delivery, Google Authenticator (RFC 6238 TOTP), phishing URL scanner, and anti-phishing stamps.",
};

export default async function VaultPage() {
  const showcase = isInteractiveBiometricsAllowed((await headers()).get("host"));
  const page = (
    <SaasGlassShell>
      <VaultHub />
    </SaasGlassShell>
  );
  return showcase ? page : <PrivateRoute>{page}</PrivateRoute>;
}
