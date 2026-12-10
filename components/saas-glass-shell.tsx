"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LazyMotion, domAnimation, m } from "framer-motion";
import {
  ShieldCheck,
  CreditCard,
  ShoppingBag,
  LockKeyhole,
  Building2,
  Code2,
  Activity,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Menu,
  LogIn,
  LogOut,
  Smartphone,
} from "lucide-react";
import { Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  labelAr: string;
  labelEn: string;
  badgeAr?: string;
  badgeEn?: string;
  icon: React.ComponentType<{ className?: string }>;
  group: "core" | "platform";
}

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    labelAr: "الدرع الشامل",
    labelEn: "Security Hub",
    icon: ShieldCheck,
    group: "core",
  },
  {
    href: "/edahabia",
    labelAr: "درع البطاقة الذهبية",
    labelEn: "Edahabia Shield",
    icon: CreditCard,
    group: "core",
  },
  {
    href: "/store",
    labelAr: "المتجر والدفع البيومتري",
    labelEn: "Biometric Store",
    icon: ShoppingBag,
    group: "core",
  },
  {
    href: "/vault",
    labelAr: "الخزنة و Google 2FA",
    labelEn: "Vault & Google 2FA",
    badgeAr: "TOTP",
    badgeEn: "TOTP",
    icon: LockKeyhole,
    group: "core",
  },
  {
    href: "/accounts",
    labelAr: "دليل البنوك الجزائرية",
    labelEn: "Algerian Banks",
    badgeAr: "16",
    badgeEn: "16",
    icon: Building2,
    group: "core",
  },
  {
    href: "/mobile",
    labelAr: "تطبيق الهاتف النقال",
    labelEn: "Mobile App",
    badgeAr: "iOS/Android",
    badgeEn: "iOS/Android",
    icon: Smartphone,
    group: "platform",
  },
  {
    href: "/developer",
    labelAr: "بوابة المطورين API",
    labelEn: "Developer API",
    icon: Code2,
    group: "platform",
  },
  {
    href: "/admin",
    labelAr: "إدارة المعاملات",
    labelEn: "Transactions Admin",
    icon: Activity,
    group: "platform",
  },
  {
    href: "/design-system",
    labelAr: "نظام التصميم",
    labelEn: "Design System",
    icon: Palette,
    group: "platform",
  },
];

const COPY = {
  ar: {
    brand: "ShieldCode DZ",
    tagline: "بوابة الدفع والسيادة الرقمية",
    coreGroup: "الأمان والدفع",
    platformGroup: "المنصات والإدارة",
    sovereigntyBadge: "القانون 18-07 • نمط هجين",
    sovereigntySub: "JWT محلي • خزنة جزائرية",
    collapseAria: "طي القائمة الجانبية",
    expandAria: "توسيع القائمة الجانبية",
    mobileMenuAria: "فتح قائمة التنقل",
    authPortal: "تسجيل الدخول",
    signOut: "خروج",
  },
  en: {
    brand: "ShieldCode DZ",
    tagline: "Sovereign Payment & Vault",
    coreGroup: "Security & Pay",
    platformGroup: "Platforms & Admin",
    sovereigntyBadge: "Law 18-07 • Hybrid DZ",
    sovereigntySub: "Supabase Auth • DZ Vault",
    collapseAria: "Collapse sidebar",
    expandAria: "Expand sidebar",
    mobileMenuAria: "Open navigation menu",
    authPortal: "Sign In",
    signOut: "Sign Out",
  },
} as const;

export interface SaasGlassShellProps {
  children: React.ReactNode;
  showTopbar?: boolean;
}

export function SaasGlassShell({ children, showTopbar = true }: SaasGlassShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { locale, dir } = useI18n();
  const { user, accessToken, signOut } = useAuth();
  const t = COPY[locale];
  const isAr = locale === "ar";
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem =
    NAV_ITEMS.find((item) =>
      item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href)
    ) ?? NAV_ITEMS[0];

  const handleSignOut = async () => {
    await signOut();
    router.replace("/login");
  };

  const renderGroup = (
    group: "core" | "platform",
    title: string,
    isCollapsed: boolean,
    onNavigate?: () => void
  ) => {
    const items = NAV_ITEMS.filter((i) => i.group === group);
    return (
      <div className="flex flex-col gap-1">
        {!isCollapsed && (
          <p className="mb-1 px-3 text-xs font-bold text-muted-foreground">
            {title}
          </p>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
          const label = isAr ? item.labelAr : item.labelEn;
          const badge = isAr ? item.badgeAr : item.badgeEn;

          const linkEl = (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition-colors duration-150",
                isCollapsed && "justify-center px-0",
                isActive
                  ? "text-primary dark:text-secondary-aqua"
                  : "text-muted-foreground hover:bg-primary/5 hover:text-foreground dark:hover:bg-white/5"
              )}
            >
              {isActive && (
                <m.span
                  layoutId="glass-sidebar-active"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                  className="pointer-events-none absolute inset-0 rounded-xl border border-primary/25 bg-primary/10 dark:border-secondary-aqua/25 dark:bg-secondary-aqua/10"
                />
              )}
              <Icon className="relative z-10 size-4 shrink-0 transition-transform duration-150 group-hover:scale-105" />
              {!isCollapsed && (
                <span className="relative z-10 flex-1 truncate">{label}</span>
              )}
              {!isCollapsed && badge && (
                <Badge
                  variant="outline"
                  className="relative z-10 h-5 px-1.5 font-mono text-xs border-primary/30 text-primary dark:border-secondary-aqua/30 dark:text-secondary-aqua"
                  dir="ltr"
                >
                  {badge}
                </Badge>
              )}
            </Link>
          );

          if (isCollapsed) {
            return (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{linkEl}</TooltipTrigger>
                <TooltipContent side={dir === "rtl" ? "left" : "right"}>
                  {label}
                </TooltipContent>
              </Tooltip>
            );
          }

          return linkEl;
        })}
      </div>
    );
  };

  return (
    <LazyMotion features={domAnimation}>
      <div dir={dir} className="relative min-h-screen w-full max-w-full overflow-x-clip flex bg-background text-foreground">
        <Toaster position="top-right" richColors />

        {/* Layer 0: GPU-Composited Ambient Mesh (60fps, transform-only) */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="ambient-orb-a absolute -top-24 start-12 size-[440px] rounded-full bg-primary/14 blur-[110px] dark:bg-primary/20" />
          <div className="ambient-orb-b absolute bottom-0 end-8 size-[400px] rounded-full bg-secondary-cyan/14 blur-[110px] dark:bg-secondary-aqua/16" />
        </div>

        {/* Layer 1: Desktop Collapsible Glass Sidebar */}
        <aside
          className={cn(
            "glass-sidebar hidden lg:flex sticky top-0 h-screen shrink-0 flex-col border-e border-border/70 dark:border-white/10 transition-[width] duration-200 ease-out z-30",
            collapsed ? "w-[74px]" : "w-[260px]"
          )}
        >
          {/* Brand Row */}
          <div
            className={cn(
              "flex items-center gap-3 px-4 py-4 border-b border-border/60 dark:border-white/10",
              collapsed && "justify-center px-2"
            )}
          >
            <Link
              href="/"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-secondary-cyan text-white shadow-sm"
            >
              <ShieldCheck className="size-5" />
            </Link>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold tracking-tight text-foreground">
                  {t.brand}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {t.tagline}
                </p>
              </div>
            )}
          </div>

          {/* Grouped Multi-Page Navigation */}
          <nav
            aria-label={t.coreGroup}
            className="flex-1 overflow-y-auto px-3 py-4 flex flex-col gap-5"
          >
            {renderGroup("core", t.coreGroup, collapsed)}
            <div className="border-t border-border/50 dark:border-white/10 pt-4">
              {renderGroup("platform", t.platformGroup, collapsed)}
            </div>
          </nav>

          {/* Footer: Sovereignty Badge + Collapse Toggle */}
          <div className="border-t border-border/60 dark:border-white/10 p-3 flex flex-col gap-2">
            {!collapsed && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 dark:border-white/10 dark:bg-white/5 p-3">
                <div className="flex items-center gap-2 text-xs font-bold text-foreground">
                  <span className="size-2 rounded-full bg-success shrink-0" />
                  <span className="truncate">{t.sovereigntyBadge}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground font-mono" dir="ltr">
                  {t.sovereigntySub}
                </p>
              </div>
            )}

            <div
              className={cn(
                "flex items-center gap-1.5",
                collapsed ? "justify-center" : "justify-between"
              )}
            >
              {!collapsed && (
                accessToken && user ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleSignOut}
                    className="h-8 px-2.5 text-xs text-muted-foreground hover:text-destructive"
                  >
                    <LogOut className="size-3.5 me-1.5" />
                    {t.signOut}
                  </Button>
                ) : (
                  <Button asChild variant="ghost" size="sm" className="h-8 px-2.5 text-xs">
                    <Link href="/login">
                      <LogIn className="size-3.5 me-1.5" />
                      {t.authPortal}
                    </Link>
                  </Button>
                )
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-label={collapsed ? t.expandAria : t.collapseAria}
              >
                {collapsed ? (
                  <PanelRightOpen className="size-4" />
                ) : (
                  <PanelRightClose className="size-4" />
                )}
              </Button>
            </div>
          </div>
        </aside>

        {/* Main Workspace Column */}
        <div className="min-w-0 max-w-full flex-1 flex flex-col overflow-x-clip">
          {showTopbar && (
            <header className="glass-workspace-bar sticky top-0 z-20 border-b border-border/60 dark:border-white/10">
              <div className="flex h-14 items-center justify-between gap-3 px-4 lg:px-6">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Mobile Drawer Trigger */}
                  <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        suppressHydrationWarning
                        className="lg:hidden size-9"
                        aria-label={t.mobileMenuAria}
                      >
                        <Menu className="size-5" />
                      </Button>
                    </SheetTrigger>
                    <SheetContent
                      dir={dir}
                      side={dir === "rtl" ? "right" : "left"}
                      className="w-[280px] max-w-[85vw] bg-background/98 backdrop-blur-xl p-4 border-border/70 dark:border-white/10 overflow-y-auto"
                    >
                      <SheetHeader className="pb-4 border-b border-border/60 dark:border-white/10">
                        <SheetTitle className="flex items-center gap-2.5 text-start">
                          <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-secondary-cyan text-white">
                            <ShieldCheck className="size-4" />
                          </span>
                          <span>{t.brand}</span>
                        </SheetTitle>
                      </SheetHeader>
                      <div className="mt-4 flex flex-col gap-5">
                        {renderGroup("core", t.coreGroup, false, () => setMobileOpen(false))}
                        <div className="border-t border-border/50 dark:border-white/10 pt-4">
                          {renderGroup("platform", t.platformGroup, false, () => setMobileOpen(false))}
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>

                  <div className="flex items-center gap-2 min-w-0">
                    <activeItem.icon className="size-4 text-primary shrink-0" />
                    <span className="truncate text-sm font-extrabold text-foreground">
                      {isAr ? activeItem.labelAr : activeItem.labelEn}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {accessToken && user && (
                    <span
                      dir="ltr"
                      className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-mono font-bold text-primary dark:text-secondary-aqua tabular-nums"
                    >
                      <span className="size-1.5 rounded-full bg-success" />
                      {user.email_masked || user.phone_masked}
                    </span>
                  )}
                  <LanguageSwitcher />
                  <ThemeToggle />
                </div>
              </div>
            </header>
          )}

          <div className="flex-1 min-w-0">{children}</div>
        </div>
      </div>
    </LazyMotion>
  );
}
