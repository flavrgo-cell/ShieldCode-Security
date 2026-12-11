import { headers } from "next/headers";
import { isInteractiveBiometricsAllowed } from "@/lib/biometrics/demo-mode";
import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { EdahabiaCardShield } from "@/components/edahabia-card-shield";

export const metadata = {
  title: "ShieldCode DZ • Edahabia Card Shield",
  description: "Enroll issuer-linked Edahabia and CIB cards for live face verification.",
};

export default async function EdahabiaPage() {
  const showcase = isInteractiveBiometricsAllowed((await headers()).get("host"));
  const page = <SaasGlassShell><EdahabiaCardShield /></SaasGlassShell>;
  return showcase ? page : <PrivateRoute>{page}</PrivateRoute>;
}
