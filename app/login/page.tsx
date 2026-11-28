import { Toaster } from "sonner";
import { AuthGatePortal } from "@/components/auth/auth-gate-portal";

export const metadata = {
  title: "تسجيل الدخول • Sign In",
  description:
    "سجّل الدخول إلى منصة ShieldCode DZ بالبريد الإلكتروني ورمز التحقق عبر Supabase Auth.",
};

export default function LoginPage() {
  return (
    <>
      <Toaster position="top-right" richColors />
      <AuthGatePortal initialMode="login" />
    </>
  );
}
