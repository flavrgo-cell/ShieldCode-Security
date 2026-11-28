import { PrivateRoute } from "@/components/auth/private-route";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { TwilioLiveTester } from "@/components/twilio-live-tester";
import { GoogleAuthenticatorCard } from "@/components/google-authenticator-card";
import { GoogleSafeBrowsingScanner } from "@/components/google-safe-browsing-scanner";
import { AntiPhishingSetup } from "@/components/anti-phishing-setup";

export const metadata = {
  title: "ShieldCode DZ • Google Authenticator 2FA, Safe Browsing & Vault",
  description:
    "Protect your Algerian accounts with Google Authenticator (RFC 6238 TOTP), Google Safe Browsing phishing URL scanner, real Twilio SMS, and AEAD encrypted anti-phishing stamps.",
};

export default function VaultPage() {
  return (
    <PrivateRoute>
      <SaasGlassShell>
        <TwilioLiveTester />
        <GoogleAuthenticatorCard />
        <GoogleSafeBrowsingScanner />
        <AntiPhishingSetup />
      </SaasGlassShell>
    </PrivateRoute>
  );
}
