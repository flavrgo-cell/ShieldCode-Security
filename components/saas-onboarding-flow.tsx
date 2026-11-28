"use client";

import React from "react";
import { AuthGatePortal, type AuthGatePortalProps } from "@/components/auth/auth-gate-portal";

export function SaasOnboardingFlow(props: AuthGatePortalProps) {
  return <AuthGatePortal {...props} />;
}
