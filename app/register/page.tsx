import { Toaster } from "sonner";
import { AuthGatePortal } from "@/components/auth/auth-gate-portal";

export const metadata = {
  title: "إنشاء حساب جديد • Create Verified Account",
  description:
    "أنشئ حسابك في منصة ShieldCode DZ عبر توثيق البريد الإلكتروني الفعلي (Supabase Auth Email OTP).",
};

export default function RegisterPage() {
  return (
    <>
      <Toaster position="top-right" richColors />
      <AuthGatePortal initialMode="signup" />
    </>
  );
}
