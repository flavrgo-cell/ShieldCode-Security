"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import {
  CopyIcon,
  CreditCardIcon,
  HomeIcon,
  KeyRoundIcon,
  LockIcon,
  SearchIcon,
  ShieldCheckIcon,
  TerminalIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  ButtonGroup,
  ButtonGroupSeparator,
} from "@/components/ui/button-group";
import { Calendar } from "@/components/ui/calendar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { DirectionProvider } from "@/components/ui/direction";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/components/ui/field";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupTextarea,
} from "@/components/ui/input-group";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Kbd } from "@/components/ui/kbd";
import { Label } from "@/components/ui/label";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "@/components/ui/menubar";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ColorPair } from "@/components/design-system/color-pair";
import {
  StateMatrix,
  previewState,
} from "@/components/design-system/state-matrix";

const COLOR_PAIRS = [
  { name: "Canvas / Ink", background: "background", foreground: "foreground" },
  { name: "Card Surface", background: "card", foreground: "card-foreground" },
  { name: "Popover Layer", background: "popover", foreground: "popover-foreground" },
  { name: "Primary CTA", background: "primary", foreground: "primary-foreground" },
  { name: "Secondary Fill", background: "secondary", foreground: "secondary-foreground" },
  { name: "Muted Band", background: "muted", foreground: "muted-foreground" },
  { name: "Accent Highlight", background: "accent", foreground: "accent-foreground" },
  { name: "Destructive", background: "destructive", foreground: "destructive-foreground" },
  { name: "Sidebar Rail", background: "sidebar", foreground: "sidebar-foreground" },
] as const;

const PALETTE_SWATCHES = [
  { label: "Sovereign Teal · --primary", className: "bg-primary" },
  { label: "Deep Vault Teal · --primary-deep", className: "bg-primary-deep" },
  { label: "Telemetry Cyan · --secondary-cyan", className: "bg-secondary-cyan" },
  { label: "Edahabia Gold · --tertiary-amber", className: "bg-tertiary-amber" },
  { label: "Success Seal · --success", className: "bg-success" },
  { label: "Optical Border · --border", className: "bg-border" },
  { label: "Focus Ring · --ring", className: "bg-ring" },
  { label: "Chart 1 · --chart-1", className: "bg-chart-1" },
  { label: "Chart 2 · --chart-2", className: "bg-chart-2" },
  { label: "Chart 3 · --chart-3", className: "bg-chart-3" },
] as const;

const TYPE_SPECIMENS = [
  {
    token: "type-display",
    spec: "2.75rem / 1.15 / 800 / -0.025em",
    use: "Hero workspace titles",
    specimen: "Sovereign Telemetry Vault",
  },
  {
    token: "type-headline",
    spec: "1.875rem / 1.2 / 800 / -0.02em",
    use: "Module headings & KPI totals",
    specimen: "Edahabia Gold BIN 6280 Shield",
  },
  {
    token: "type-title",
    spec: "1.25rem / 1.35 / 700 / -0.01em",
    use: "Cards, modals & institution headers",
    specimen: "Banque Nationale d'Algérie (BNA)",
  },
  {
    token: "type-body",
    spec: "1rem / 1.65 / 500 / 0",
    use: "Default verification copy",
    specimen: "Every biometric transaction requires your anti-phishing phrase.",
  },
  {
    token: "type-body-sm",
    spec: "0.875rem / 1.5 / 500 / 0",
    use: "Descriptions & form guidance",
    specimen: "PIN verification links remain active for 15 minutes.",
  },
  {
    token: "type-caption",
    spec: "0.75rem / 1.4 / 600 / 0",
    use: "Timestamps & audit metadata",
    specimen: "Verified via Algerie Poste Settlement Rail",
  },
  {
    token: "type-label",
    spec: "0.8125rem / 1.4 / 700 / +0.02em",
    use: "20-digit RIB/RIP, PAN & OTP numerals",
    specimen: "00799999004123456790 · 6280••••4821",
  },
] as const;

const SPACING_LADDER = [
  { name: "xs", px: "4px", barClass: "w-1" },
  { name: "sm", px: "8px", barClass: "w-2" },
  { name: "md", px: "16px", barClass: "w-4" },
  { name: "lg", px: "24px", barClass: "w-6" },
  { name: "xl", px: "32px", barClass: "w-8" },
  { name: "2xl", px: "48px", barClass: "w-12" },
] as const;

const RADIUS_STEPS = [
  { token: "sm · 6px", use: "Small accents & badges", radiusClass: "rounded-sm" },
  { token: "md · 10px", use: "Menu items & chips", radiusClass: "rounded-md" },
  { token: "lg · 16px", use: "Buttons & inputs", radiusClass: "rounded-lg" },
  { token: "xl · 24px", use: "Cards & modals", radiusClass: "rounded-xl" },
  { token: "pill · 9999px", use: "Live status badges", radiusClass: "rounded-full" },
] as const;

const BUTTON_VARIANTS = [
  "default",
  "secondary",
  "outline",
  "ghost",
  "destructive",
  "link",
] as const;

const INPUT_STATES = [
  "default",
  "hover",
  "focus",
  "disabled",
  "invalid",
] as const;

export function FoundationsAndActionsSection() {
  const [channelMode, setChannelMode] = React.useState("sms");
  const [date, setDate] = React.useState<Date | undefined>(() => new Date(2026, 10, 22));
  const [sliderValue, setSliderValue] = React.useState<number[]>([65]);
  const [otp, setOtp] = React.useState("849201");
  const [rtlChoice, setRtlChoice] = React.useState("edahabia");

  const form = useForm<{ merchantPhrase: string }>({
    defaultValues: { merchantPhrase: "Bachir34" },
  });

  return (
    <div className="flex flex-col gap-12">
      {/* FOUNDATIONS */}
      <section id="foundations" className="flex flex-col gap-8 scroll-mt-24">
        <div className="flex flex-col gap-1">
          <h2 className="type-headline text-foreground">Foundations</h2>
          <p className="type-body-sm text-muted-foreground">
            Contrast-checked color pairs, palette tokens, typography scale, spacing, radius, and elevation.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {COLOR_PAIRS.map((pair) => (
            <ColorPair
              key={pair.name}
              name={pair.name}
              background={pair.background}
              foreground={pair.foreground}
            />
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Semantic Palette Swatches</CardTitle>
            <CardDescription>
              Brand teal, telemetry cyan, reserved Edahabia postal gold, and structural border tokens.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            {PALETTE_SWATCHES.map((swatch) => (
              <div key={swatch.label} className="flex flex-col gap-2">
                <div className={`h-12 w-full rounded-lg border ${swatch.className}`} />
                <span className="type-caption text-muted-foreground">{swatch.label}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Typography Scale (`type-*` utilities)</CardTitle>
            <CardDescription>
              Cairo for Arabic RTL and Plus Jakarta Sans for English LTR, with tabular monospace numerals.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col gap-4">
              {TYPE_SPECIMENS.map((item) => (
                <div
                  key={item.token}
                  className="grid grid-cols-1 md:grid-cols-12 gap-2 items-baseline border-b pb-3 last:border-b-0 last:pb-0"
                >
                  <span className="md:col-span-3 type-label text-primary">{item.token}</span>
                  <span className="md:col-span-3 type-caption text-muted-foreground">{item.spec}</span>
                  <span className="md:col-span-2 type-caption text-muted-foreground">{item.use}</span>
                  <span className={`md:col-span-4 truncate text-foreground ${item.token}`}>
                    {item.specimen}
                  </span>
                </div>
              ))}
            </div>
            <Separator />
            <p className="type-body max-w-[68ch] text-foreground">
              ShieldCode embeds <code className="type-label text-primary">SHIELD-DZ-2026</code> inside
              verified Algérie Poste and CIB alerts so cardholders can confirm genuine messages before
              authorizing settlement.
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Spacing Ladder</CardTitle>
              <CardDescription>4px base rhythm across controls and bands.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {SPACING_LADDER.map((step) => (
                <div key={step.name} className="flex items-center justify-between gap-4">
                  <span className="type-label text-muted-foreground">
                    {step.name} · {step.px}
                  </span>
                  <div className={`h-3 rounded-sm bg-primary ${step.barClass}`} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Radius Scale</CardTitle>
              <CardDescription>Consistent corner geometry by role.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {RADIUS_STEPS.map((step) => (
                <div key={step.token} className="flex items-center justify-between gap-3">
                  <div className="flex flex-col">
                    <span className="type-label text-foreground">{step.token}</span>
                    <span className="type-caption text-muted-foreground">{step.use}</span>
                  </div>
                  <div className={`size-9 border bg-secondary ${step.radiusClass}`} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Elevation & Icons</CardTitle>
              <CardDescription>Offset optical depth + 2px Lucide scale.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="rounded-lg border bg-card p-3 shadow-retina-card type-body-sm">
                Retina Card · Resting Panels
              </div>
              <div className="rounded-lg border bg-card p-3 shadow-retina-glass type-body-sm">
                Retina Glass · Command Sidebar
              </div>
              <div className="rounded-lg border bg-primary p-3 text-primary-foreground shadow-retina-glow type-body-sm">
                Retina Glow · Primary CTA
              </div>
              <div className="flex items-center gap-4 pt-1 text-foreground">
                <ShieldCheckIcon className="size-4" />
                <LockIcon className="size-5" />
                <KeyRoundIcon className="size-6 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>
      </section>

      <Separator />

      {/* ACTIONS */}
      <section id="actions" className="flex flex-col gap-6 scroll-mt-24">
        <div className="flex flex-col gap-1">
          <h2 className="type-headline text-foreground">Actions & Toggles</h2>
          <p className="type-body-sm text-muted-foreground">
            Pinned Button variant × state matrix, ButtonGroup, Toggle, ToggleGroup, Badge, and Kbd.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Button State Matrix</CardTitle>
            <CardDescription>
              Default, hover, focus, active, disabled, plus loading Spinner composition.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6">
            <StateMatrix
              rows={BUTTON_VARIANTS}
              render={(variant, state) => (
                <Button variant={variant} size="sm" {...previewState(state)}>
                  Verify
                </Button>
              )}
            />
            <div className="flex flex-wrap items-center gap-3">
              <Button size="xs">XS Control</Button>
              <Button size="sm">
                <LockIcon data-icon="inline-start" />
                Leading Icon
              </Button>
              <Button size="default" disabled>
                <Spinner data-icon="inline-start" />
                Processing
              </Button>
              <Button size="lg" variant="outline">
                Large Outline
                <ShieldCheckIcon data-icon="inline-end" />
              </Button>
              <Button size="icon-sm" variant="secondary" aria-label="Copy token">
                <CopyIcon />
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>ButtonGroup & Kbd</CardTitle>
              <CardDescription>Paired vault commands with shortcuts.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <ButtonGroup>
                <Button variant="outline" size="sm">Approve</Button>
                <ButtonGroupSeparator />
                <Button variant="outline" size="sm">Reject</Button>
              </ButtonGroup>
              <div className="flex items-center gap-2 type-body-sm text-muted-foreground">
                <span>Command search</span>
                <Kbd>Ctrl</Kbd>
                <Kbd>K</Kbd>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Toggle & ToggleGroup</CardTitle>
              <CardDescription>Discrete 2–5 option selection (Radix single mode).</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <Toggle aria-label="Protect SMS links" defaultPressed variant="outline">
                <ShieldCheckIcon data-icon="inline-start" />
                Link Wrapper
              </Toggle>
              <ToggleGroup
                type="single"
                variant="outline"
                spacing={2}
                value={channelMode}
                onValueChange={(val) => {
                  if (val) setChannelMode(val);
                }}
              >
                <ToggleGroupItem value="sms">SMS</ToggleGroupItem>
                <ToggleGroupItem value="email">Email</ToggleGroupItem>
                <ToggleGroupItem value="push">Push</ToggleGroupItem>
              </ToggleGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Badge Roles</CardTitle>
              <CardDescription>Semantic status indicators instead of raw spans.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-2">
              <Badge>Approved</Badge>
              <Badge variant="secondary">+99.8% SLA</Badge>
              <Badge variant="outline">BIN 6280</Badge>
              <Badge variant="destructive">Revoked Key</Badge>
            </CardContent>
          </Card>
        </div>
      </section>

      <Separator />

      {/* INPUTS */}
      <section id="inputs" className="flex flex-col gap-6 scroll-mt-24">
        <div className="flex flex-col gap-1">
          <h2 className="type-headline text-foreground">Inputs & Field Composition</h2>
          <p className="type-body-sm text-muted-foreground">
            Composed with FieldSet, FieldLegend, FieldGroup, Field, InputGroup, SelectGroup, InputOTP, and Calendar.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Field & Validation States</CardTitle>
              <CardDescription>Default, invalid (`data-invalid` + `aria-invalid`), and disabled controls.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-6">
              <StateMatrix
                rows={["input"] as const}
                states={INPUT_STATES}
                render={(_, state) => (
                  <Input
                    aria-label={`Sample input ${state}`}
                    defaultValue={state === "invalid" ? "invalid@" : "Bachir34"}
                    aria-invalid={state === "invalid" || undefined}
                    {...previewState(state)}
                  />
                )}
              />
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="ds-rib">Algerian 20-Digit RIB / RIP</FieldLabel>
                  <Input id="ds-rib" dir="ltr" defaultValue="00799999004123456790" />
                  <FieldDescription>Starts with 007 for Algérie Poste or bank code.</FieldDescription>
                </Field>
                <Field data-invalid>
                  <FieldLabel htmlFor="ds-phrase-invalid">Anti-Phishing Code</FieldLabel>
                  <Input id="ds-phrase-invalid" defaultValue="ab" aria-invalid />
                  <FieldError>Minimum 3 characters required.</FieldError>
                </Field>
                <Field data-disabled>
                  <FieldLabel htmlFor="ds-key-disabled">Key Digest (Immutable)</FieldLabel>
                  <Input id="ds-key-disabled" disabled defaultValue="sha256:9f82c1..." />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>InputGroup, SelectGroup & Pickers</CardTitle>
              <CardDescription>Search addons, Textarea, Select, Checkbox, Switch, Radio, Slider, InputOTP.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <InputGroup>
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput placeholder="Search Algerian bank or RIB..." />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton>Clear</InputGroupButton>
                </InputGroupAddon>
              </InputGroup>

              <InputGroup>
                <InputGroupTextarea rows={2} placeholder="Audit policy note..." />
              </InputGroup>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field>
                  <FieldLabel htmlFor="ds-provider">Provider Select</FieldLabel>
                  <Select defaultValue="edahabia">
                    <SelectTrigger id="ds-provider">
                      <SelectValue placeholder="Choose method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Algerian Rails</SelectLabel>
                        <SelectItem value="edahabia">Edahabia BIN 6280</SelectItem>
                        <SelectItem value="baridimob">BaridiMob</SelectItem>
                        <SelectItem value="eccp">CIB / ECCP</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <Label htmlFor="ds-plain-notes">Plain Textarea</Label>
                  <Textarea id="ds-plain-notes" rows={2} placeholder="Reviewer sign-off..." />
                </Field>
              </div>

              <FieldSet>
                <FieldLegend variant="label">Vault Controls</FieldLegend>
                <FieldGroup className="gap-3">
                  <Field orientation="horizontal">
                    <Checkbox id="ds-chk-selfie" defaultChecked />
                    <FieldLabel htmlFor="ds-chk-selfie">Require live selfie</FieldLabel>
                  </Field>
                  <Field orientation="horizontal">
                    <Switch id="ds-sw-wrap" defaultChecked />
                    <FieldContent>
                      <FieldTitle>Sovereign Link Wrapping</FieldTitle>
                      <FieldDescription>Rewrite SMS links through /go/:hash.</FieldDescription>
                    </FieldContent>
                  </Field>
                </FieldGroup>
              </FieldSet>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <RadioGroup defaultValue="strict" className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="strict" id="ds-r1" />
                    <Label htmlFor="ds-r1">Strict Modulo-97</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="sandbox" id="ds-r2" />
                    <Label htmlFor="ds-r2">Sandbox Mode</Label>
                  </div>
                </RadioGroup>

                <div className="flex flex-col gap-2">
                  <Label>Session Timeout ({sliderValue[0]} min)</Label>
                  <Slider value={sliderValue} onValueChange={setSliderValue} max={120} step={5} />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label>6-Digit Verification OTP</Label>
                  <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
                <Form {...form}>
                  <FormField
                    control={form.control}
                    name="merchantPhrase"
                    render={({ field }) => (
                      <FormItem className="max-w-48">
                        <FormLabel>Form Hook Sample</FormLabel>
                        <FormControl>
                          <Input {...field} />
                        </FormControl>
                        <FormDescription>Bound to react-hook-form.</FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </Form>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Settlement Window Calendar</CardTitle>
            <CardDescription>Audit date range picker using theme primary tokens.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-start">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              className="rounded-xl border"
            />
          </CardContent>
        </Card>
      </section>

      <Separator />

      {/* NAVIGATION & RTL */}
      <section id="navigation" className="flex flex-col gap-6 scroll-mt-24">
        <div className="flex flex-col gap-1">
          <h2 className="type-headline text-foreground">Navigation & RTL DirectionProvider</h2>
          <p className="type-body-sm text-muted-foreground">
            Tabs, Breadcrumb, Pagination, NavigationMenu, Menubar, inline Sidebar, and DirectionProvider dir=&quot;rtl&quot;.
          </p>
        </div>

        <Card>
          <CardContent className="flex flex-col gap-6 pt-6">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">ShieldCode</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbEllipsis />
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Design System</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <Menubar>
                <MenubarMenu>
                  <MenubarTrigger>Vault</MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem>
                      New Key <MenubarShortcut>Ctrl+N</MenubarShortcut>
                    </MenubarItem>
                    <MenubarSeparator />
                    <MenubarItem>Export Logs</MenubarItem>
                  </MenubarContent>
                </MenubarMenu>
                <MenubarMenu>
                  <MenubarTrigger>Audit</MenubarTrigger>
                  <MenubarContent>
                    <MenubarItem>Verify RIB</MenubarItem>
                  </MenubarContent>
                </MenubarMenu>
              </Menubar>

              <NavigationMenu>
                <NavigationMenuList>
                  <NavigationMenuItem>
                    <NavigationMenuTrigger>Portals</NavigationMenuTrigger>
                    <NavigationMenuContent>
                      <div className="flex w-56 flex-col gap-2 p-3">
                        <NavigationMenuLink href="/admin">Admin Monitoring</NavigationMenuLink>
                        <NavigationMenuLink href="/developer">Developer API</NavigationMenuLink>
                      </div>
                    </NavigationMenuContent>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
            </div>

            <Tabs defaultValue="all" className="w-full">
              <TabsList>
                <TabsTrigger value="all">All Rails</TabsTrigger>
                <TabsTrigger value="edahabia">Edahabia</TabsTrigger>
                <TabsTrigger value="cib">CIB / ECCP</TabsTrigger>
              </TabsList>
              <TabsContent value="all" className="pt-3 type-body-sm text-muted-foreground">
                16 Algerian banking and postal institutions configured with instant Modulo-97 checks.
              </TabsContent>
              <TabsContent value="edahabia" className="pt-3 type-body-sm text-muted-foreground">
                BIN 6280 Algérie Poste cards masked down to the last 4 digits.
              </TabsContent>
              <TabsContent value="cib" className="pt-3 type-body-sm text-muted-foreground">
                Interbank settlement checks over the GIE Monétique rail.
              </TabsContent>
            </Tabs>

            <DirectionProvider dir="rtl">
              <div dir="rtl" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-muted/40 p-4">
                <span className="type-body-sm font-bold text-foreground">
                  مثال التوجيه العربي الصحيح (DirectionProvider RTL):
                </span>
                <ToggleGroup
                  type="single"
                  variant="outline"
                  spacing={1}
                  value={rtlChoice}
                  onValueChange={(v) => {
                    if (v) setRtlChoice(v);
                  }}
                >
                  <ToggleGroupItem value="edahabia">الذهبية</ToggleGroupItem>
                  <ToggleGroupItem value="baridimob">بريدي موب</ToggleGroupItem>
                  <ToggleGroupItem value="eccp">بطاقة CIB</ToggleGroupItem>
                </ToggleGroup>
              </div>
            </DirectionProvider>

            <div className="rounded-xl border overflow-hidden">
              <SidebarProvider className="min-h-0">
                <Sidebar collapsible="none" className="w-56 border-e">
                  <SidebarContent>
                    <SidebarGroup>
                      <SidebarGroupLabel>Command Rail Preview</SidebarGroupLabel>
                      <SidebarGroupContent>
                        <SidebarMenu>
                          <SidebarMenuItem>
                            <SidebarMenuButton isActive>
                              <HomeIcon />
                              <span>Overview</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                          <SidebarMenuItem>
                            <SidebarMenuButton>
                              <CreditCardIcon />
                              <span>Edahabia Shield</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                          <SidebarMenuItem>
                            <SidebarMenuButton>
                              <TerminalIcon />
                              <span>Developer API</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        </SidebarMenu>
                      </SidebarGroupContent>
                    </SidebarGroup>
                  </SidebarContent>
                </Sidebar>
                <div className="flex flex-1 flex-col justify-between p-4 bg-background">
                  <div className="flex flex-col gap-1">
                    <span className="type-title">Framed Sidebar Shell</span>
                    <span className="type-body-sm text-muted-foreground">
                      Renders inline (`collapsible=&quot;none&quot;`) matching the Two-Zone Command Architecture.
                    </span>
                  </div>
                  <Pagination className="justify-start pt-4">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious href="#navigation" />
                      </PaginationItem>
                      <PaginationItem>
                        <PaginationLink href="#navigation" isActive>1</PaginationLink>
                      </PaginationItem>
                      <PaginationItem>
                        <PaginationLink href="#navigation">2</PaginationLink>
                      </PaginationItem>
                      <PaginationItem>
                        <PaginationEllipsis />
                      </PaginationItem>
                      <PaginationItem>
                        <PaginationNext href="#navigation" />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              </SidebarProvider>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
