"use client";

import * as React from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ChevronsUpDownIcon,
  FolderIcon,
  MoreHorizontalIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Toaster } from "@/components/ui/sonner";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { FoundationsAndActionsSection } from "@/components/design-system/showcase-sections";
import { useI18n } from "@/lib/i18n";

const SAMPLE_CHART_DATA = [
  { rail: "Edahabia", verified: 420 },
  { rail: "BaridiMob", verified: 310 },
  { rail: "CIB/ECCP", verified: 260 },
  { rail: "RedotPay", verified: 140 },
];

const SAMPLE_CHART_CONFIG: ChartConfig = {
  verified: {
    label: "Verified Settlements",
    color: "var(--chart-1)",
  },
};

const SAMPLE_TRANSACTIONS = [
  {
    id: "TXN-8901",
    account: "6280••••4821",
    amount: "42,000 د.ج",
    status: "Approved",
  },
  {
    id: "TXN-8902",
    account: "BARI-12345",
    amount: "18,500 د.ج",
    status: "Pending",
  },
  {
    id: "TXN-8903",
    account: "00799999004123456790",
    amount: "63,000 د.ج",
    status: "Approved",
  },
] as const;

export function DesignSystemShowcase() {
  const { dir } = useI18n();
  const [collapsibleOpen, setCollapsibleOpen] = React.useState(false);

  return (
    <div dir={dir} className="min-h-screen bg-background text-foreground">
      <Toaster position="top-right" richColors />

      <header className="sticky top-0 z-30 border-b bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-retina-glow">
              <ShieldCheckIcon className="size-5" />
            </div>
            <div className="flex flex-col">
              <h1 className="type-title text-foreground">ShieldCode &amp; SecurePay</h1>
              <span className="type-caption text-muted-foreground">Themed from DESIGN.md</span>
            </div>
          </div>

          <nav aria-label="Design System Sections" className="hidden lg:flex items-center gap-2">
            {[
              { href: "#foundations", label: "Foundations" },
              { href: "#actions", label: "Actions" },
              { href: "#inputs", label: "Inputs" },
              { href: "#navigation", label: "Navigation" },
              { href: "#data-display", label: "Data" },
              { href: "#feedback", label: "Feedback" },
              { href: "#overlays", label: "Overlays" },
              { href: "#recipe", label: "Recipe" },
            ].map((anchor) => (
              <Button key={anchor.href} asChild variant="ghost" size="sm">
                <a href={anchor.href}>{anchor.label}</a>
              </Button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LanguageSwitcher />
            <Button asChild size="sm">
              <Link href="/">
                <ArrowLeftIcon data-icon="inline-start" />
                Platform
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6">
        {/* OVERVIEW */}
        <section className="flex flex-col gap-6">
          <div className="rounded-3xl border bg-card p-6 sm:p-10 shadow-retina-card flex flex-col gap-4">
            <h2 className="type-display text-foreground">The Sovereign Telemetry Vault</h2>
            <p className="type-body max-w-[68ch] text-muted-foreground">
              Canonical `shadcn/ui` showcase aligned to DESIGN.md tokens, bilingual Arabic RTL / English LTR
              ergonomics via `DirectionProvider`, and high-contrast Algerian banking instrumentation.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="lg">Primary Vault Action</Button>
              <Button size="lg" variant="outline">Secondary Control</Button>
            </div>
          </div>
        </section>

        <FoundationsAndActionsSection />

        <Separator />

        {/* DATA DISPLAY */}
        <section id="data-display" className="flex flex-col gap-6 scroll-mt-24">
          <div className="flex flex-col gap-1">
            <h2 className="type-headline text-foreground">Data Display</h2>
            <p className="type-body-sm text-muted-foreground">
              Table, Chart, Card, Item, Avatar, Accordion, Collapsible, Carousel, ScrollArea, Resizable, and AspectRatio.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Settlement Ledger Table</CardTitle>
                <CardDescription>Tabular DZD amounts and masked Algerian account IDs.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>ID</TableHead>
                      <TableHead>Account</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead className="text-end">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {SAMPLE_TRANSACTIONS.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="type-label">{tx.id}</TableCell>
                        <TableCell dir="ltr" className="type-label">{tx.account}</TableCell>
                        <TableCell className="type-label">{tx.amount}</TableCell>
                        <TableCell className="text-end">
                          <Badge variant={tx.status === "Approved" ? "default" : "secondary"}>
                            {tx.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Verification Volume Chart</CardTitle>
                <CardDescription>Shadcn ChartContainer wrapping Recharts with `--chart-1` token.</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={SAMPLE_CHART_CONFIG} className="h-52 w-full">
                  <BarChart data={SAMPLE_CHART_DATA}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="rail" tickLine={false} axisLine={false} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="verified" fill="var(--color-verified)" radius={6} />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Item, Avatar & Collapsible</CardTitle>
                <CardDescription>Always includes AvatarFallback.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Item variant="outline">
                  <ItemMedia>
                    <Avatar className="size-10">
                      <AvatarImage src="/icon.svg" alt="Owner Avatar" />
                      <AvatarFallback>BE</AvatarFallback>
                    </Avatar>
                  </ItemMedia>
                  <ItemContent>
                    <ItemTitle>El Bachir El Ibrahimi</ItemTitle>
                    <ItemDescription>BIN 6280 •••• 4821 Verified</ItemDescription>
                  </ItemContent>
                  <ItemActions>
                    <Badge variant="secondary">Active</Badge>
                  </ItemActions>
                </Item>

                <Collapsible open={collapsibleOpen} onOpenChange={setCollapsibleOpen}>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" size="sm" className="w-full justify-between">
                      <span>Audit Metadata</span>
                      <ChevronsUpDownIcon data-icon="inline-end" />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="pt-2 type-body-sm text-muted-foreground">
                    Signed under Law 18-07 with SHA-256 verification digest.
                  </CollapsibleContent>
                </Collapsible>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Accordion & ScrollArea</CardTitle>
                <CardDescription>Expandable rules inside bounded scroll.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <Accordion type="single" collapsible defaultValue="r1">
                  <AccordionItem value="r1">
                    <AccordionTrigger>Why BIN 6280 validation?</AccordionTrigger>
                    <AccordionContent>
                      Identifies Algérie Poste Edahabia cards before initiating biometric capture.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="r2">
                    <AccordionTrigger>What does Modulo-97 verify?</AccordionTrigger>
                    <AccordionContent>
                      Validates full 20-digit Algerian RIB/RIP routing checksums locally.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                <ScrollArea className="h-24 rounded-md border p-3">
                  <div className="flex flex-col gap-1.5 type-label text-muted-foreground">
                    <span>[12:01] verified · 6280••••4821</span>
                    <span>[12:03] stamped · Bachir34</span>
                    <span>[12:05] settled · BARI-12345</span>
                    <span>[12:08] rotated · sc_live_981a</span>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Carousel, Resizable & AspectRatio</CardTitle>
                <CardDescription>Structured media & split panels.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <AspectRatio ratio={16 / 9} className="rounded-lg border bg-secondary flex items-center justify-center">
                  <span className="type-label text-secondary-foreground">16:9 Biometric Frame</span>
                </AspectRatio>
                <div className="px-8">
                  <Carousel>
                    <CarouselContent>
                      {["Step 1: Method", "Step 2: Selfie", "Step 3: Phrase"].map((slide) => (
                        <CarouselItem key={slide}>
                          <div className="rounded-md border p-3 text-center type-body-sm">{slide}</div>
                        </CarouselItem>
                      ))}
                    </CarouselContent>
                    <CarouselPrevious />
                    <CarouselNext />
                  </Carousel>
                </div>
                <div className="h-20 rounded-md border">
                  <ResizablePanelGroup direction="horizontal">
                    <ResizablePanel defaultSize={50} className="flex items-center justify-center type-caption">
                      Sidebar Rail
                    </ResizablePanel>
                    <ResizableHandle withHandle />
                    <ResizablePanel defaultSize={50} className="flex items-center justify-center type-caption">
                      Stage
                    </ResizablePanel>
                  </ResizablePanelGroup>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <Separator />

        {/* FEEDBACK */}
        <section id="feedback" className="flex flex-col gap-6 scroll-mt-24">
          <div className="flex flex-col gap-1">
            <h2 className="type-headline text-foreground">Feedback, Loading & Empty States</h2>
            <p className="type-body-sm text-muted-foreground">
              Alert, Sonner toast, Progress, Spinner, Skeleton, and Empty components.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="flex flex-col gap-4">
              <Alert>
                <CheckCircle2Icon />
                <AlertTitle>Anti-Phishing Stamp Verified</AlertTitle>
                <AlertDescription>
                  Incoming SMS matched registered secret phrase <span className="type-label">Bachir34</span>.
                </AlertDescription>
              </Alert>

              <Alert variant="destructive">
                <AlertCircleIcon />
                <AlertTitle>Expired Verification Token</AlertTitle>
                <AlertDescription>
                  Transaction approval links expire after 15 minutes for holder protection.
                </AlertDescription>
              </Alert>

              <Card>
                <CardHeader>
                  <CardTitle>Progress, Spinner, Toast & Skeleton</CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <Progress value={78} />
                  <div className="flex items-center gap-4">
                    <Spinner className="size-5 text-primary" />
                    <Skeleton className="h-4 flex-1" />
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toast.success("ShieldCode audit toast triggered.")}
                    >
                      Trigger Sonner
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="pt-6">
                <Empty className="border">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <FolderIcon />
                    </EmptyMedia>
                    <EmptyTitle>No flagged transactions</EmptyTitle>
                    <EmptyDescription>
                      All linked Algerian accounts passed cryptographic and selfie checks.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button size="sm" variant="outline">Refresh Ledger</Button>
                  </EmptyContent>
                </Empty>
              </CardContent>
            </Card>
          </div>
        </section>

        <Separator />

        {/* OVERLAYS */}
        <section id="overlays" className="flex flex-col gap-6 scroll-mt-24">
          <div className="flex flex-col gap-1">
            <h2 className="type-headline text-foreground">Overlays & Command Palette</h2>
            <p className="type-body-sm text-muted-foreground">
              Dialog, AlertDialog, Sheet, Drawer, Popover, HoverCard, Tooltip, DropdownMenu, ContextMenu, and Command.
            </p>
          </div>

          <Card>
            <CardContent className="flex flex-col gap-6 pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">Open Dialog</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Verification Summary</DialogTitle>
                      <DialogDescription>DialogTitle is always required for accessibility.</DialogDescription>
                    </DialogHeader>
                    <p className="type-body-sm text-muted-foreground">Ready for settlement approval.</p>
                  </DialogContent>
                </Dialog>

                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">Revoke Key (AlertDialog)</Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Revoke production API key?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Active banking webhooks using this key will immediately stop authenticating.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction>Revoke Key</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>

                <Sheet>
                  <SheetTrigger asChild>
                    <Button variant="outline" size="sm">Open Sheet</Button>
                  </SheetTrigger>
                  <SheetContent>
                    <SheetHeader>
                      <SheetTitle>Inspector Side Panel</SheetTitle>
                      <SheetDescription>View audit headers and IP telemetry.</SheetDescription>
                    </SheetHeader>
                  </SheetContent>
                </Sheet>

                <Drawer>
                  <DrawerTrigger asChild>
                    <Button variant="outline" size="sm">Open Drawer</Button>
                  </DrawerTrigger>
                  <DrawerContent>
                    <DrawerHeader>
                      <DrawerTitle>Mobile Confirmation Drawer</DrawerTitle>
                      <DrawerDescription>Bottom sheet presentation for touch workflows.</DrawerDescription>
                    </DrawerHeader>
                    <DrawerFooter>
                      <DrawerClose asChild>
                        <Button variant="outline">Close</Button>
                      </DrawerClose>
                    </DrawerFooter>
                  </DrawerContent>
                </Drawer>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" size="sm">Popover</Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64">
                    <p className="type-body-sm">Modulo-97 check confirmed valid Algerian RIB prefix 007.</p>
                  </PopoverContent>
                </Popover>

                <HoverCard>
                  <HoverCardTrigger asChild>
                    <Button variant="link" size="sm">@algerie-poste</Button>
                  </HoverCardTrigger>
                  <HoverCardContent>
                    <p className="type-body-sm font-bold">Algérie Poste (BIN 6280)</p>
                    <p className="type-caption text-muted-foreground">National Edahabia settlement rail.</p>
                  </HoverCardContent>
                </HoverCard>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm">Tooltip Hint</Button>
                  </TooltipTrigger>
                  <TooltipContent>SHA-256 digest only — plaintext never stored.</TooltipContent>
                </Tooltip>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="icon-sm" aria-label="Row actions">
                      <MoreHorizontalIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                    <DropdownMenuGroup>
                      <DropdownMenuItem>Inspect Transaction</DropdownMenuItem>
                      <DropdownMenuItem>Copy Reference</DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>

                <ContextMenu>
                  <ContextMenuTrigger className="rounded-md border border-dashed px-3 py-1.5 type-caption text-muted-foreground">
                    Right-click area (ContextMenu)
                  </ContextMenuTrigger>
                  <ContextMenuContent>
                    <ContextMenuGroup>
                      <ContextMenuItem>Copy RIB</ContextMenuItem>
                      <ContextMenuItem>Verify SHA-256</ContextMenuItem>
                    </ContextMenuGroup>
                  </ContextMenuContent>
                </ContextMenu>
              </div>

              <Command className="rounded-xl border">
                <CommandInput placeholder="Jump to ShieldCode command..." />
                <CommandList>
                  <CommandEmpty>No matching commands.</CommandEmpty>
                  <CommandGroup heading="Workspace Modules">
                    <CommandItem>
                      <ShieldCheckIcon />
                      <span>Universal Security Phrase</span>
                    </CommandItem>
                    <CommandItem>
                      <SparklesIcon />
                      <span>Edahabia BIN 6280 Shield</span>
                    </CommandItem>
                  </CommandGroup>
                </CommandList>
              </Command>
            </CardContent>
          </Card>
        </section>

        <Separator />

        {/* DO / DON'T & SCOPED DARK BAND + RECIPE */}
        <section id="rules" className="flex flex-col gap-6 scroll-mt-24">
          <div className="flex flex-col gap-1">
            <h2 className="type-headline text-foreground">DESIGN.md Do &amp; Don&apos;t Pairs</h2>
            <p className="type-body-sm text-muted-foreground">
              Visual acceptance pairs directly reflecting ShieldCode &amp; SecurePay rules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-primary">Do — One Primary Action Per Group</CardTitle>
                <CardDescription>Pair primary settlement CTA with an outline secondary button.</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-3">
                <Button>Approve Payment</Button>
                <Button variant="outline">Cancel</Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-destructive">Don&apos;t — Competing Primary Actions</CardTitle>
                <CardDescription>Two filled primary buttons obscure hierarchy during verification.</CardDescription>
              </CardHeader>
              <CardContent className="flex gap-3">
                <Button>Approve Payment</Button>
                <Button>Review Later</Button>
              </CardContent>
            </Card>
          </div>

          {/* Scoped Dark Band Preview */}
          <div className="dark rounded-3xl border bg-background p-6 sm:p-8 text-foreground flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="type-title text-foreground">Scoped Obsidian Dark Surface Band</h3>
                <p className="type-body-sm text-muted-foreground">
                  Same semantic tokens automatically resolve onto `#020c12` / `#061820` surfaces.
                </p>
              </div>
              <Badge>LIVE DARK TOKEN CHECK</Badge>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button>Primary Dark CTA</Button>
              <Button variant="secondary">Elevated Surface</Button>
              <Button variant="outline">Hairline Outline</Button>
            </div>
          </div>
        </section>

        {/* REALISTIC EXAMPLE SCREEN RECIPE */}
        <section id="recipe" className="flex flex-col gap-6 scroll-mt-24 pb-12">
          <Card>
            <CardHeader>
              <CardTitle>Screen Recipe: Biometric Policy Settings</CardTitle>
              <CardDescription>Built strictly with DESIGN.md tokens and composed shadcn components.</CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldTitle>Enforce Edahabia BIN 6280 Masking</FieldTitle>
                    <FieldDescription>Never store raw 16-digit PANs after client validation.</FieldDescription>
                  </FieldContent>
                  <Switch defaultChecked />
                </Field>
                <Separator />
                <Field>
                  <FieldLabel htmlFor="recipe-rail">Default Settlement Rail</FieldLabel>
                  <Select defaultValue="algerie-poste">
                    <SelectTrigger id="recipe-rail">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="algerie-poste">Algérie Poste (CCP / Edahabia)</SelectItem>
                        <SelectItem value="cib">CIB GIE Monétique</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </FieldGroup>
            </CardContent>
            <CardFooter className="justify-end gap-2">
              <Button variant="outline">Reset</Button>
              <Button>Save Policy</Button>
            </CardFooter>
          </Card>
        </section>
      </main>
    </div>
  );
}
