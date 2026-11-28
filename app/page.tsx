import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { HomeHubView } from "@/components/home-hub-view";

export default function HomePage() {
  return (
    <PrivateRoute>
      <SaasGlassShell>
        <HomeHubView />
      </SaasGlassShell>
    </PrivateRoute>
  );
}
