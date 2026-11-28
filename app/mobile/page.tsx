import { SaasGlassShell } from "@/components/saas-glass-shell";
import { MobileCompanionSimulator } from "@/components/mobile-companion-simulator";

export const metadata = {
  title: "ShieldCode DZ Mobile • Native iOS & Android Companion",
  description:
    "Interactive preview and architecture hub for the ShieldCode DZ Expo / React Native mobile application.",
};

export default function MobileCompanionPage() {
  return (
    <SaasGlassShell>
      <MobileCompanionSimulator />
    </SaasGlassShell>
  );
}
