import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { AlgerianAccountsDirectory } from "@/components/algerian-accounts-directory";

export const metadata = {
  title: "ShieldCode DZ • Algerian Banks & RIP/RIB Directory",
  description:
    "Verify 20-digit Algérie Poste RIP and interbank RIB accounts across 16 Algerian institutions.",
};

export default function AccountsPage() {
  return (
    <PrivateRoute>
      <SaasGlassShell>
        <AlgerianAccountsDirectory />
      </SaasGlassShell>
    </PrivateRoute>
  );
}
