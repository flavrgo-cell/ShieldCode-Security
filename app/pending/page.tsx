"use client";

import { useEffect, useMemo, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { useI18n } from "@/lib/i18n";
import {
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Mail,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import type { Transaction } from "@/lib/types";

const CURRENCY_FORMATTERS = new Map<string, Intl.NumberFormat>();

function formatCurrency(amount: number, currency = "USD") {
  let fmt = CURRENCY_FORMATTERS.get(currency);
  if (!fmt) {
    fmt = new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    });
    CURRENCY_FORMATTERS.set(currency, fmt);
  }
  return fmt.format(amount);
}

const COPY = {
  ar: {
    brand: "بوابة SecurePay الآمنة",
    subtitle: "حالة المعاملة",
    noIdError: "لم يتم توفير معرف المعاملة",
    notFoundError: "لم يتم العثور على المعاملة",
    notFoundTitle: "المعاملة غير موجودة",
    notFoundDesc: "المعاملة التي تبحث عنها غير موجودة أو تم حذفها.",
    backHome: "العودة إلى الرئيسية",
    pendingBadge: "بانتظار التحقق",
    pendingTitle: "في انتظار موافقتك",
    pendingDesc: "أرسلنا رسالة تحقق إلى مالك الحساب. يرجى مراجعة بريدك للموافقة على هذه المعاملة أو رفضها.",
    approvedBadge: "تمت الموافقة",
    approvedTitle: "تمت الموافقة على المعاملة",
    approvedDesc: "خبر سار! قام مالك الحساب بتأكيد والموافقة على هذه المعاملة. يمكنك المتابعة الآن.",
    rejectedBadge: "مرفوضة",
    rejectedTitle: "تم رفض المعاملة",
    rejectedDesc: "قام مالك الحساب برفض هذه المعاملة. إذا كنت تعتقد أن هذا خطأ، يرجى التواصل مع الدعم.",
    expiredBadge: "منتهية الصلاحية",
    expiredTitle: "انتهت صلاحية التحقق",
    expiredDesc: "انتهت صلاحية هذه المعاملة. يرجى بدء معاملة جديدة لإتمام الدفع.",
    unknownTitle: "حالة غير معروفة",
    unknownDesc: "تعذر تحديد حالة المعاملة.",
    detailsHeading: "تفاصيل المعاملة",
    amountLabel: "المبلغ",
    merchantLabel: "التاجر / المتجر",
    accountIdLabel: "معرف الحساب",
    transactionIdLabel: "معرف المعاملة",
    emailSentTitle: "تم إرسال بريد التحقق",
    emailSentDesc: "تم إرسال رسالة تحقق إلى مالك الحساب المسجل. سيتم تحديث هذه الصفحة تلقائياً فور استجابته.",
    listening: "بانتظار التحديثات المباشرة...",
    startNew: "بدء معاملة جديدة",
  },
  en: {
    brand: "SecurePay Gateway",
    subtitle: "Transaction Status",
    noIdError: "No transaction ID provided",
    notFoundError: "Transaction not found",
    notFoundTitle: "Transaction Not Found",
    notFoundDesc: "The transaction you're looking for doesn't exist.",
    backHome: "Back to Home",
    pendingBadge: "Pending Verification",
    pendingTitle: "Awaiting Your Approval",
    pendingDesc: "We've sent a verification email to the account owner. Please check your email and approve or reject this transaction.",
    approvedBadge: "Approved",
    approvedTitle: "Transaction Approved",
    approvedDesc: "Great news! The account owner has verified and approved this transaction. You may proceed with the payment.",
    rejectedBadge: "Rejected",
    rejectedTitle: "Transaction Rejected",
    rejectedDesc: "The account owner has rejected this transaction. If you believe this is an error, please contact support.",
    expiredBadge: "Expired",
    expiredTitle: "Verification Expired",
    expiredDesc: "This transaction has expired. Please start a new transaction to proceed with your payment.",
    unknownTitle: "Unknown Status",
    unknownDesc: "Unable to determine transaction status.",
    detailsHeading: "Transaction Details",
    amountLabel: "Amount",
    merchantLabel: "Merchant",
    accountIdLabel: "Account ID",
    transactionIdLabel: "Transaction ID",
    emailSentTitle: "Verification Email Sent",
    emailSentDesc: "A verification email has been sent to the registered account owner. This page will automatically update once they respond.",
    listening: "Listening for updates...",
    startNew: "Start New Transaction",
  },
} as const;

function PendingContent() {
  const searchParams = useSearchParams();
  const transactionId = searchParams.get("id");
  const { locale, dir } = useI18n();
  const t = COPY[locale];
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    let active = true;

    const fetchTransaction = async () => {
      if (!transactionId) {
        if (active) {
          setError(t.noIdError);
          setLoading(false);
        }
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("transactions")
        .select("*")
        .eq("id", transactionId)
        .single();

      if (!active) return;

      if (fetchError) {
        setError(t.notFoundError);
      } else {
        setTransaction(data);
      }
      setLoading(false);
    };

    fetchTransaction();

    if (!transactionId) {
      return () => {
        active = false;
      };
    }

    const channel = supabase
      .channel(`transaction-${transactionId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "transactions",
          filter: `id=eq.${transactionId}`,
        },
        (payload) => {
          if (active) {
            setTransaction(payload.new as Transaction);
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [transactionId, supabase, t.noIdError, t.notFoundError]);

  const headerBar = (
    <header className="border-b bg-card/80 backdrop-blur-sm">
      <div className="max-w-3xl mx-auto px-4 py-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Shield className="size-5 text-primary" />
          </div>
          <div>
            <h1 className="font-semibold text-foreground">{t.brand}</h1>
            <p className="text-xs text-muted-foreground">{t.subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );

  if (loading) {
    return (
      <div dir={dir} className="min-h-screen bg-background flex flex-col">
        {headerBar}
        <div className="flex-1 flex items-center justify-center">
          <Spinner className="size-8 text-primary" />
        </div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div dir={dir} className="min-h-screen bg-background flex flex-col">
        {headerBar}
        <div className="flex-1 flex items-center justify-center p-4">
          <Card className="max-w-md w-full">
            <CardContent className="pt-6 text-center">
              <AlertTriangle className="size-12 mx-auto text-destructive mb-4" />
              <h2 className="text-xl font-semibold mb-2">{t.notFoundTitle}</h2>
              <p className="text-muted-foreground mb-4">{error || t.notFoundDesc}</p>
              <Button asChild>
                <Link href="/">
                  <BackIcon data-icon="inline-start" />
                  {t.backHome}
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const getStatusDisplay = () => {
    switch (transaction.status) {
      case "pending":
        return {
          icon: <Clock className="size-16 text-tertiary-amber" />,
          badge: (
            <Badge className="bg-tertiary-amber/10 text-tertiary-amber border-tertiary-amber/30">
              <Clock className="size-3 me-1" />
              {t.pendingBadge}
            </Badge>
          ),
          title: t.pendingTitle,
          description: t.pendingDesc,
          bgColor: "bg-tertiary-amber/5",
        };
      case "approved":
        return {
          icon: <CheckCircle className="size-16 text-success" />,
          badge: (
            <Badge className="bg-success/10 text-success border-success/30">
              <CheckCircle className="size-3 me-1" />
              {t.approvedBadge}
            </Badge>
          ),
          title: t.approvedTitle,
          description: t.approvedDesc,
          bgColor: "bg-success/5",
        };
      case "rejected":
        return {
          icon: <XCircle className="size-16 text-destructive" />,
          badge: (
            <Badge className="bg-destructive/10 text-destructive border-destructive/30">
              <XCircle className="size-3 me-1" />
              {t.rejectedBadge}
            </Badge>
          ),
          title: t.rejectedTitle,
          description: t.rejectedDesc,
          bgColor: "bg-destructive/5",
        };
      case "expired":
        return {
          icon: <AlertTriangle className="size-16 text-muted-foreground" />,
          badge: (
            <Badge variant="secondary">
              <AlertTriangle className="size-3 me-1" />
              {t.expiredBadge}
            </Badge>
          ),
          title: t.expiredTitle,
          description: t.expiredDesc,
          bgColor: "bg-muted/50",
        };
      default:
        return {
          icon: <Clock className="size-16 text-muted-foreground" />,
          badge: <Badge variant="outline">{transaction.status}</Badge>,
          title: t.unknownTitle,
          description: t.unknownDesc,
          bgColor: "bg-muted/50",
        };
    }
  };

  const statusDisplay = getStatusDisplay();

  return (
    <div dir={dir} className="min-h-screen bg-background">
      {headerBar}

      <main className="max-w-3xl mx-auto px-4 py-8">
        <Card className="overflow-hidden">
          <div className={`${statusDisplay.bgColor} p-8 text-center border-b`}>
            <div className="flex justify-center mb-4">
              {statusDisplay.icon}
            </div>
            <div className="mb-3">{statusDisplay.badge}</div>
            <h2 className="text-2xl font-bold mb-2">{statusDisplay.title}</h2>
            <p className="text-muted-foreground max-w-md mx-auto">
              {statusDisplay.description}
            </p>
          </div>

          <CardContent className="p-6 flex flex-col gap-6">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">{t.detailsHeading}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">{t.amountLabel}</p>
                  <p className="text-2xl font-bold tabular-nums">
                    {formatCurrency(Number(transaction.amount), transaction.currency)}
                  </p>
                </div>
                <div className="p-4 bg-muted/50 rounded-lg">
                  <p className="text-sm text-muted-foreground mb-1">{t.merchantLabel}</p>
                  <p className="text-lg font-semibold">{transaction.merchant_name}</p>
                </div>
              </div>
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground mb-1">{t.accountIdLabel}</p>
                <p className="font-mono font-medium" dir="ltr">{transaction.account_id}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">{t.transactionIdLabel}</p>
                <p className="font-mono text-xs" dir="ltr">{transaction.id}</p>
              </div>
            </div>

            {transaction.status === "pending" && (
              <>
                <Separator />
                <Alert>
                  <Mail />
                  <AlertTitle>{t.emailSentTitle}</AlertTitle>
                  <AlertDescription>{t.emailSentDesc}</AlertDescription>
                </Alert>

                <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                  <Spinner />
                  <span>{t.listening}</span>
                </div>
              </>
            )}

            <div className="flex justify-center pt-4">
              <Button asChild variant="outline">
                <Link href="/">
                  <BackIcon data-icon="inline-start" />
                  {t.startNew}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

export default function PendingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Spinner className="size-8 text-primary" />
      </div>
    }>
      <PendingContent />
    </Suspense>
  );
}
