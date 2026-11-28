"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Search,
  RefreshCw,
  Eye,
  Users,
  DollarSign,
  Activity,
} from "lucide-react";
import type { Transaction } from "@/lib/types";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { SaasGlassShell } from "@/components/saas-glass-shell";
import { useI18n } from "@/lib/i18n";

const ADMIN_COPY = {
  ar: {
    title: "لوحة تحكم SecurePay",
    subtitle: "مراقبة المعاملات والتحقق المباشر",
    refresh: "تحديث",
    total: "الإجمالي",
    pending: "قيد الانتظار",
    approved: "مقبولة",
    rejected: "مرفوضة",
    expired: "منتهية",
    volume: "حجم العمليات",
    transactionsTitle: "سجل المعاملات",
    transactionsDesc: "مراقبة ومراجعة جميع طلبات التحقق من الدفع",
    searchPlaceholder: "ابحث في المعاملات...",
    tabAll: "الكل",
    emptyTitle: "لا توجد معاملات مطابقة",
    emptyDesc: "جرّب تعديل مرشّح الحالة أو نص البحث.",
    colTransaction: "المعاملة",
    colAccount: "الحساب",
    colAmount: "المبلغ",
    colStatus: "الحالة",
    colDate: "التاريخ",
    colActions: "الإجراءات",
  },
  en: {
    title: "SecurePay Admin",
    subtitle: "Transaction Monitoring",
    refresh: "Refresh",
    total: "Total",
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    expired: "Expired",
    volume: "Volume",
    transactionsTitle: "Transactions",
    transactionsDesc: "Monitor and review all payment verification requests",
    searchPlaceholder: "Search transactions...",
    tabAll: "All",
    emptyTitle: "No transactions found",
    emptyDesc: "Try adjusting the status filter or search query.",
    colTransaction: "Transaction",
    colAccount: "Account",
    colAmount: "Amount",
    colStatus: "Status",
    colDate: "Date",
    colActions: "Actions",
  },
} as const;
import { cn } from "@/lib/utils";

const TransactionDetailModal = dynamic(
  () =>
    import("@/components/transaction-detail-modal").then(
      (m) => m.TransactionDetailModal
    ),
  { ssr: false }
);

const ADMIN_DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const CURRENCY_FORMATTERS = new Map<string, Intl.NumberFormat>();

function formatDate(date: string) {
  return ADMIN_DATE_FORMATTER.format(new Date(date));
}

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

export default function AdminDashboard() {
  const { locale } = useI18n();
  const t = ADMIN_COPY[locale];
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  const supabase = useMemo(() => createClient(), []);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("transactions")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setTransactions(data);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    fetchTransactions();

    // Set up real-time subscription
    const channel = supabase
      .channel("transactions-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "transactions",
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            setTransactions((prev) => [payload.new as Transaction, ...prev]);
          } else if (payload.eventType === "UPDATE") {
            setTransactions((prev) =>
              prev.map((t) => (t.id === payload.new.id ? (payload.new as Transaction) : t))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTransactions, supabase]);

  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let totalAmount = 0;
    for (const t of transactions) {
      if (t.status === "pending") pending++;
      else if (t.status === "approved") approved++;
      else if (t.status === "rejected") rejected++;
      totalAmount += Number(t.amount);
    }
    return {
      total: transactions.length,
      pending,
      approved,
      rejected,
      totalAmount,
    };
  }, [transactions]);

  const deferredSearchQuery = useDeferredValue(searchQuery);

  const filteredTransactions = useMemo(() => {
    const query = deferredSearchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      if (activeTab !== "all" && t.status !== activeTab) return false;
      if (!query) return true;
      return (
        t.account_id.toLowerCase().includes(query) ||
        t.merchant_name.toLowerCase().includes(query) ||
        t.id.toLowerCase().includes(query)
      );
    });
  }, [transactions, activeTab, deferredSearchQuery]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="bg-tertiary-amber/10 text-tertiary-amber border-tertiary-amber/30">
            <Clock className="size-3 me-1" />
            {t.pending}
          </Badge>
        );
      case "approved":
        return (
          <Badge variant="outline" className="bg-success/10 text-success border-success/30">
            <CheckCircle className="size-3 me-1" />
            {t.approved}
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/30">
            <XCircle className="size-3 me-1" />
            {t.rejected}
          </Badge>
        );
      case "expired":
        return (
          <Badge variant="outline" className="bg-muted text-muted-foreground">
            <AlertTriangle className="size-3 me-1" />
            {t.expired}
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <SaasGlassShell>
      <div className="min-h-full">
        {/* Sub-Header */}
        <div className="border-b border-border/60 dark:border-white/10 bg-card/40 backdrop-blur-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Shield className="size-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-foreground">{t.title}</h1>
                  <p className="text-sm text-muted-foreground">{t.subtitle}</p>
                </div>
              </div>
              <Button variant="outline" onClick={fetchTransactions} disabled={loading}>
                {loading ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <RefreshCw data-icon="inline-start" />
                )}
                {t.refresh}
              </Button>
            </div>
          </div>
        </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Card className="glass-panel">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Activity className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t.total}</p>
                  <p className="text-2xl font-semibold tabular-nums">{stats.total}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-panel">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-tertiary-amber/10">
                  <Clock className="size-5 text-tertiary-amber" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t.pending}</p>
                  <p className="text-2xl font-semibold tabular-nums">{stats.pending}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-panel">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-success/10">
                  <CheckCircle className="size-5 text-success" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t.approved}</p>
                  <p className="text-2xl font-semibold tabular-nums">{stats.approved}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-panel">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <XCircle className="size-5 text-destructive" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t.rejected}</p>
                  <p className="text-2xl font-semibold tabular-nums">{stats.rejected}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="glass-panel">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <DollarSign className="size-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t.volume}</p>
                  <p className="text-2xl font-semibold tabular-nums" dir="ltr">
                    {formatCurrency(stats.totalAmount)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Transactions Table */}
        <Card className="glass-panel">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle>{t.transactionsTitle}</CardTitle>
                <CardDescription>{t.transactionsDesc}</CardDescription>
              </div>
              <InputGroup className="w-full sm:w-64">
                <InputGroupAddon>
                  <Search />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder={t.searchPlaceholder}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </InputGroup>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="mb-4">
                <TabsTrigger value="all">{t.tabAll} ({stats.total})</TabsTrigger>
                <TabsTrigger value="pending">{t.pending} ({stats.pending})</TabsTrigger>
                <TabsTrigger value="approved">{t.approved} ({stats.approved})</TabsTrigger>
                <TabsTrigger value="rejected">{t.rejected} ({stats.rejected})</TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="mt-0">
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Spinner className="size-6 text-muted-foreground" />
                  </div>
                ) : filteredTransactions.length === 0 ? (
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <Users />
                      </EmptyMedia>
                      <EmptyTitle>{t.emptyTitle}</EmptyTitle>
                      <EmptyDescription>{t.emptyDesc}</EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b">
                          <th className="text-start py-3 px-4 text-sm font-medium text-muted-foreground">
                            {t.colTransaction}
                          </th>
                          <th className="text-start py-3 px-4 text-sm font-medium text-muted-foreground">
                            {t.colAccount}
                          </th>
                          <th className="text-start py-3 px-4 text-sm font-medium text-muted-foreground">
                            {t.colAmount}
                          </th>
                          <th className="text-start py-3 px-4 text-sm font-medium text-muted-foreground">
                            {t.colStatus}
                          </th>
                          <th className="text-start py-3 px-4 text-sm font-medium text-muted-foreground">
                            {t.colDate}
                          </th>
                          <th className="text-end py-3 px-4 text-sm font-medium text-muted-foreground">
                            {t.colActions}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredTransactions.map((transaction) => (
                          <tr
                            key={transaction.id}
                            className="border-b last:border-0 hover:bg-muted/50 transition-colors"
                          >
                            <td className="py-3 px-4">
                              <div>
                                <p className="font-medium text-sm">{transaction.merchant_name}</p>
                                <p className="text-xs text-muted-foreground font-mono">
                                  {transaction.id.slice(0, 8)}...
                                </p>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <p className="text-sm font-mono">{transaction.account_id}</p>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold">
                                {formatCurrency(Number(transaction.amount), transaction.currency)}
                              </p>
                            </td>
                            <td className="py-3 px-4">{getStatusBadge(transaction.status)}</td>
                            <td className="py-3 px-4">
                              <p className="text-sm text-muted-foreground">
                                {formatDate(transaction.created_at)}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-end">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedTransaction(transaction)}
                              >
                                <Eye data-icon="inline-start" />
                                View
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>

      {/* Transaction Detail Modal */}
      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}
      </div>
    </SaasGlassShell>
  );
}
