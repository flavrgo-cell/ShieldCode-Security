import React, { createContext, useContext, useState } from "react";
import { TOKENS } from "../theme/tokens";

export interface PaymentApprovalRequest {
  id: string;
  token: string;
  merchantAr: string;
  categoryAr: string;
  amountDzd: number;
  cardMasked: string;
  stampShown: string;
  stampMatches: boolean;
  timestampAr: string;
  status: "pending" | "approved" | "rejected";
}

interface MobileStoreValue {
  isDark: boolean;
  toggleTheme: () => void;
  palette: typeof TOKENS.colors.dark | typeof TOKENS.colors.light;
  phoneE164: string;
  setPhoneE164: (phone: string) => void;
  personalStamp: string;
  setPersonalStamp: (stamp: string) => void;
  cardFrozen: boolean;
  toggleCardFrozen: () => void;
  requests: PaymentApprovalRequest[];
  decideRequest: (id: string, status: "approved" | "rejected") => void;
}

const INITIAL_REQUESTS: PaymentApprovalRequest[] = [
  {
    id: "tx-dz-901",
    token: "demo-tok-901",
    merchantAr: "اتصالات الجزائر — إيدوم فايبر",
    categoryAr: "تسديد فاتورة رسمية • بوابة SATIM",
    amountDzd: 3600,
    cardMasked: "6280 •••• •••• 4829",
    stampShown: "صقر-الأوراس-29",
    stampMatches: true,
    timestampAr: "منذ 18 ثانية",
    status: "pending",
  },
  {
    id: "tx-dz-902",
    token: "demo-tok-902",
    merchantAr: "متجر إلكتروني غير موثّق (رابط خارجي)",
    categoryAr: "طلب سحب مشبوه • بدون ختم مطابق",
    amountDzd: 48500,
    cardMasked: "6280 •••• •••• 4829",
    stampShown: "بدون-ختم",
    stampMatches: false,
    timestampAr: "منذ دقيقتين",
    status: "pending",
  },
];

const MobileStoreContext = createContext<MobileStoreValue | null>(null);

export function MobileStoreProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(true);
  const [phoneE164, setPhoneE164] = useState("+213550123456");
  const [personalStamp, setPersonalStamp] = useState("صقر-الأوراس-29");
  const [cardFrozen, setCardFrozen] = useState(false);
  const [requests, setRequests] = useState<PaymentApprovalRequest[]>(INITIAL_REQUESTS);

  const decideRequest = (id: string, status: "approved" | "rejected") => {
    setRequests((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
  };

  return (
    <MobileStoreContext.Provider
      value={{
        isDark,
        toggleTheme: () => setIsDark((d) => !d),
        palette: isDark ? TOKENS.colors.dark : TOKENS.colors.light,
        phoneE164,
        setPhoneE164,
        personalStamp,
        setPersonalStamp,
        cardFrozen,
        toggleCardFrozen: () => setCardFrozen((f) => !f),
        requests,
        decideRequest,
      }}
    >
      {children}
    </MobileStoreContext.Provider>
  );
}

export function useMobileStore() {
  const ctx = useContext(MobileStoreContext);
  if (!ctx) throw new Error("useMobileStore must be used inside MobileStoreProvider");
  return ctx;
}
