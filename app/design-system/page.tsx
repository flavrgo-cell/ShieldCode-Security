import type { Metadata } from "next";
import { DesignSystemShowcase } from "@/components/design-system/design-system-showcase";

export const metadata: Metadata = {
  title: "ShieldCode Design System Showcase",
  description:
    "Interactive shadcn/ui component showcase and DESIGN.md token audit for ShieldCode & SecurePay.",
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
