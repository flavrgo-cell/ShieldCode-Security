import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { EdahabiaCardShield } from "@/components/edahabia-card-shield";

export const metadata = {
  title: "ShieldCode DZ • Edahabia Card Shield",
  description:
    "Zero-knowledge Algérie Poste Edahabia BIN 6280 card protection and anti-phishing vault.",
};

export default function EdahabiaPage() {
  return (
    <PrivateRoute>
      <SaasGlassShell>
        <EdahabiaCardShield />
      </SaasGlassShell>
    </PrivateRoute>
  );
}
