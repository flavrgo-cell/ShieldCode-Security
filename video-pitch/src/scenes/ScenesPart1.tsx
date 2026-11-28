import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  CreditCard,
  Database,
  KeyRound,
  Layers,
  Link2,
  Lock,
  Mail,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { COLORS, FONT_MONO } from "../theme";
import {
  AnimatedCounter,
  FadeSlide,
  GlassCard,
  IconBadge,
  Ltr,
  SceneShell,
  SlideHeader,
} from "../components/VaultChrome";

// ============================================================================
// SCENE 1: الغلاف التنفيذي (Executive Cover)
// ============================================================================
export const Scene01Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const shieldScale = spring({ frame, fps, config: { damping: 14, stiffness: 90 } });
  const ringRotate = frame * 0.25;
  const ringRotateRev = -frame * 0.18;

  return (
    <SceneShell>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: "100%", gap: 60 }}>
        {/* Right Column (RTL Start): Title & Value Prop */}
        <div style={{ flex: "1 1 58%", display: "flex", flexDirection: "column", gap: 22 }}>
          <FadeSlide delay={4} direction="up">
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                padding: "10px 24px",
                borderRadius: 999,
                backgroundColor: COLORS.elevatedGlass,
                border: `1.5px solid ${COLORS.teal}`,
                color: COLORS.aqua,
                fontSize: 18,
                fontWeight: 700,
              }}
            >
              <span>عرض تنفيذي للمستثمرين والشركاء</span>
              <span style={{ opacity: 0.5 }}>•</span>
              <span>الجزائر <Ltr>2026</Ltr></span>
            </div>
          </FadeSlide>

          <FadeSlide delay={14} direction="up">
            <h1 style={{ margin: 0, fontSize: 74, fontWeight: 800, lineHeight: 1.15, color: COLORS.ink }}>
              رمز مكافحة التصيّد
              <br />
              والدرع المالي السيادي
            </h1>
          </FadeSlide>

          <FadeSlide delay={26} direction="up">
            <div style={{ fontSize: 28, fontWeight: 700, color: COLORS.teal }}>
              <Ltr bold>ShieldCode &amp; SecurePay</Ltr>
              <span style={{ margin: "0 12px", color: COLORS.muted }}>—</span>
              <span>منظومة موثوق / <Ltr bold>DzExpress</Ltr></span>
            </div>
          </FadeSlide>

          <FadeSlide delay={38} direction="up">
            <p style={{ margin: 0, fontSize: 23, lineHeight: 1.6, color: COLORS.muted, maxWidth: 880 }}>
              البنية التحتية السيادية الأولى في الجزائر لحماية الاتصالات المالية والمدفوعات الرقمية: دمج كود الأمان الشخصي المسبق مع المصادقة البيومترية الحية ونواة التشفير <Ltr bold color={COLORS.ink}>Rust/Axum</Ltr>.
            </p>
          </FadeSlide>

          {/* 3 Sovereign Metric Cards */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20, marginTop: 18 }}>
            {[
              { title: <>نواة <Ltr bold>Rust / Axum</Ltr></>, sub: <Ltr mono>AES-256-GCM + Zeroize</Ltr>, border: COLORS.teal, delay: 52 },
              { title: <>القانون <Ltr bold>18-07</Ltr></>, sub: <>سيادة كاملة + عزل <Ltr>RLS</Ltr></>, border: COLORS.aqua, delay: 64 },
              { title: <><Ltr bold>16</Ltr> مؤسسة مالية</>, sub: <>بريد الجزائر + <Ltr>27</Ltr> مساراً</>, border: COLORS.gold, delay: 76 },
            ].map((item, i) => (
              <FadeSlide key={i} delay={item.delay} direction="up">
                <GlassCard borderColor={item.border} padding="18px 20px" radius={18} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink }}>{item.title}</div>
                  <div style={{ fontSize: 15, color: COLORS.muted, marginTop: 6 }}>{item.sub}</div>
                </GlassCard>
              </FadeSlide>
            ))}
          </div>
        </div>

        {/* Left Column (RTL End): Animated Sovereign Shield Vault Emblem */}
        <div style={{ flex: "0 0 38%", display: "flex", flexDirection: "column", alignItems: "center", gap: 36 }}>
          <div style={{ position: "relative", width: 440, height: 440, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {/* Outer dashed rotating telemetry ring */}
            <svg
              width={440}
              height={440}
              viewBox="0 0 440 440"
              style={{ position: "absolute", transform: `rotate(${ringRotate}deg)` }}
            >
              <circle cx="220" cy="220" r="208" fill="none" stroke={COLORS.borderBright} strokeWidth="2" strokeDasharray="12 10" />
            </svg>
            {/* Middle aqua ring */}
            <svg
              width={360}
              height={360}
              viewBox="0 0 360 360"
              style={{ position: "absolute", transform: `rotate(${ringRotateRev}deg)` }}
            >
              <circle cx="180" cy="180" r="168" fill="none" stroke={COLORS.teal} strokeWidth="2.5" strokeOpacity="0.45" />
              <circle cx="180" cy="180" r="136" fill="none" stroke={COLORS.aqua} strokeWidth="2" strokeDasharray="5 12" strokeOpacity="0.6" />
            </svg>
            {/* Center Vault Shield */}
            <div
              style={{
                width: 210,
                height: 210,
                borderRadius: "50%",
                background: COLORS.surface,
                border: `3px solid ${COLORS.teal}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 50px rgba(20, 184, 166, 0.35)",
                transform: `scale(${shieldScale})`,
              }}
            >
              <ShieldCheck size={108} color={COLORS.aqua} strokeWidth={1.8} />
            </div>
          </div>

          <FadeSlide delay={68} direction="up" style={{ width: "100%" }}>
            <GlassCard borderColor={COLORS.borderBright} padding="18px 24px" radius={18} glow style={{ textAlign: "center" }}>
              <div style={{ fontSize: 19, fontWeight: 700, color: COLORS.aqua }}>
                ختم التحقق النشط: <Ltr mono bold color={COLORS.ink}>DZ-SHIELD-94</Ltr>
              </div>
              <div style={{ fontSize: 15, color: COLORS.muted, marginTop: 6 }}>
                حماية فورية عبر <Ltr>SMS</Ltr> • البريد الإلكتروني • إشعارات التطبيق
              </div>
            </GlassCard>
          </FadeSlide>
        </div>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 2: المشكلة في السوق الجزائري (The Market Problem)
// ============================================================================
export const Scene02Problem: React.FC = () => {
  const threats = [
    {
      icon: <AlertTriangle size={28} />,
      color: COLORS.danger,
      bg: COLORS.dangerBg,
      title: <>1. التصيّد الاحتيالي عبر الرسائل والروابط (<Ltr>Phishing &amp; Smishing</Ltr>)</>,
      desc: <>انتحال صفة بريد الجزائر وشركات التوصيل عبر رسائل <Ltr>SMS</Ltr> مزيفة لسرقة بيانات البطاقة الذهبية ورموز <Ltr>OTP</Ltr> دون أي علامة بصرية موثّقة.</>,
      delay: 16,
    },
    {
      icon: <CreditCard size={28} />,
      color: COLORS.goldSoft,
      bg: "rgba(36, 26, 9, 0.9)",
      title: <>2. غياب التحقق من الهوية الحية (<Ltr>Card-Not-Present Fraud</Ltr>)</>,
      desc: "استغلال بيانات البطاقات المسروقة في عمليات شراء فورية عبر الإنترنت دون إثبات وجود صاحب الحساب الفعلي أمام الشاشة وقت الدفع.",
      delay: 34,
    },
    {
      icon: <Lock size={28} />,
      color: COLORS.teal,
      bg: COLORS.elevated,
      title: "3. مخاطر تخزين بيانات البطاقات وغياب الفهرسة العمياء",
      desc: <>افتقار المنصات المحلية للتشفير صفري المعرفة (<Ltr>Zero-Knowledge</Ltr>) مما يعرّض بيانات المواطنين للتسريب ومخالفة القانون الجزائري <Ltr bold>18-07</Ltr>.</>,
      delay: 52,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title="المشكلة: تصاعد الاحتيال الرقمي في منظومة الدفع الجزائرية"
        subtitle={<>مع تسارع استخدام البطاقة الذهبية (<Ltr>Edahabia</Ltr>) و <Ltr>BaridiMob</Ltr> و <Ltr>CIB</Ltr>، يواجه المواطن والتاجر 3 ثغرات حرجة</>}
      />

      <div style={{ display: "grid", gridTemplateColumns: "1.45fr 1fr", gap: 34, alignItems: "stretch" }}>
        {/* Right Column: 3 Threat Cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {threats.map((t, i) => (
            <FadeSlide key={i} delay={t.delay} direction="right">
              <GlassCard borderColor={COLORS.borderBright} padding="24px 28px" style={{ display: "flex", alignItems: "center", gap: 22 }}>
                <IconBadge color={t.color} bg={t.bg} size={64}>{t.icon}</IconBadge>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 23, fontWeight: 800, color: COLORS.ink, marginBottom: 8 }}>{t.title}</div>
                  <div style={{ fontSize: 18, color: COLORS.muted, lineHeight: 1.55 }}>{t.desc}</div>
                </div>
              </GlassCard>
            </FadeSlide>
          ))}
        </div>

        {/* Left Column: Fake SMS vs ShieldCode Authenticated SMS */}
        <FadeSlide delay={40} direction="left" style={{ height: "100%" }}>
          <GlassCard borderColor={COLORS.borderBright} bg={COLORS.elevatedGlass} padding="26px 28px" style={{ height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 20 }}>
            <div style={{ fontSize: 25, fontWeight: 800, textAlign: "center", color: COLORS.ink }}>
              لماذا ينخدع المستخدم اليوم؟
            </div>

            <FadeSlide delay={60} direction="up">
              <GlassCard borderColor={COLORS.danger} bg={COLORS.dangerBg} padding="20px 22px" radius={18}>
                <div style={{ display: "inline-block", padding: "5px 14px", borderRadius: 999, backgroundColor: "#3B0D1D", border: `1px solid ${COLORS.danger}`, color: "#FDA4AF", fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                  رسالة تصيّد مزيفة ✗
                </div>
                <div style={{ fontSize: 17.5, color: "#FECDD3", lineHeight: 1.6 }}>
                  «عزيزي العميل، تم تعليق بطاقتك الذهبية مؤقتاً. يرجى تحديث بياناتك فوراً عبر الرابط التالي...»
                  <br />
                  <strong style={{ color: "#FB7185" }}>← لا يوجد رمز شخصي — تشبه الرسائل الرسمية تماماً!</strong>
                </div>
              </GlassCard>
            </FadeSlide>

            <FadeSlide delay={88} direction="up">
              <GlassCard borderColor={COLORS.teal} bg={COLORS.successBg} padding="20px 22px" radius={18} glow>
                <div style={{ display: "inline-block", padding: "5px 14px", borderRadius: 999, backgroundColor: "#0A3830", border: `1px solid ${COLORS.teal}`, color: COLORS.aqua, fontSize: 15, fontWeight: 700, marginBottom: 12 }}>
                  رسالة موثّقة بدرع <Ltr>ShieldCode</Ltr> ✓
                </div>
                <div style={{ fontSize: 17.5, color: COLORS.ink, lineHeight: 1.6 }}>
                  «رمزك الأمني: <Ltr mono bold color={COLORS.aqua}>BACHIR34</Ltr> — هذه الرسالة رسمية من منصتنا.
                  تأكيد معاملة <Ltr bold>14,500</Ltr> د.ج عبر <Ltr mono color={COLORS.teal}>/go/a8f9...</Ltr>»
                  <br />
                  <strong style={{ color: COLORS.teal }}>← تحقق بصري فوري خلال ثانية واحدة بلا معدات إضافية!</strong>
                </div>
              </GlassCard>
            </FadeSlide>
          </GlassCard>
        </FadeSlide>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 3: الحل رباعي الطبقات (4-Layer Sovereign Solution)
// ============================================================================
export const Scene03Solution: React.FC = () => {
  const layers = [
    {
      tag: "الطبقة 1 • تحقق بشري فوري",
      tagColor: COLORS.aqua,
      border: COLORS.teal,
      icon: <ShieldCheck size={30} />,
      iconColor: COLORS.teal,
      iconBg: COLORS.elevated,
      title: <>رمز مكافحة التصيّد الشخصي (<Ltr>Anti-Phishing</Ltr>)</>,
      desc: <>سلسلة مخصصة (<Ltr>6–12</Ltr> حرفاً/رقماً) يختارها المستخدم وتُدمج آلياً في كل رسالة <Ltr>SMS</Ltr> أو بريد أو إشعار تطبيق. غياب الرمز يكشف التزوير فوراً.</>,
      delay: 14,
    },
    {
      tag: "الطبقة 2 • إثبات الحضور الحي",
      tagColor: COLORS.aqua,
      border: COLORS.aqua,
      icon: <Camera size={30} />,
      iconColor: COLORS.aqua,
      iconBg: COLORS.elevated,
      title: <>المصادقة البيومترية الحية (<Ltr>WebRTC Selfie</Ltr>)</>,
      desc: <>إلزام المشتري بالتقاط صورة ذاتية حية مباشرة عبر المتصفح (<Ltr>WebRTC / HTML5 Canvas</Ltr>) قبل الدفع، وإرسالها لمالك الحساب للموافقة الفورية.</>,
      delay: 28,
    },
    {
      tag: "الطبقة 3 • تغليف الروابط",
      tagColor: COLORS.aqua,
      border: COLORS.cyan,
      icon: <Link2 size={30} />,
      iconColor: COLORS.teal,
      iconBg: COLORS.elevated,
      title: <>بوابة العبور الآمن المشفرة (<Ltr mono>/go/[hash]</Ltr>)</>,
      desc: <>تغليف الروابط المالية وروابط التوصيل بتواقيع <Ltr mono>128-bit Base64URL</Ltr> وميزانية فتح محدودة لعرض ختم الأمان الشخصي قبل التوجيه.</>,
      delay: 42,
    },
    {
      tag: <>الطبقة 4 • بريد الجزائر <Ltr mono bold>BIN 6280</Ltr></>,
      tagColor: COLORS.goldSoft,
      border: COLORS.gold,
      icon: <CreditCard size={30} />,
      iconColor: COLORS.goldSoft,
      iconBg: "rgba(36, 26, 9, 0.92)",
      title: <>درع البطاقة الذهبية (<Ltr>Zero-Exposure Shield</Ltr>)</>,
      desc: <>حماية البطاقة الذهبية (<Ltr mono>BIN 6280</Ltr>) و <Ltr>CIB</Ltr> ببصمة <Ltr mono>HMAC-SHA256</Ltr> وعرض مقنّع (<Ltr mono>6280 •••• 4821</Ltr>) مع منع تخزين <Ltr mono>PAN / CVV2 / PIN</Ltr>.</>,
      delay: 56,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title="الحل المقترح: درع حماية رباعي الطبقات يقضي على التصيّد"
        subtitle="منظومة متكاملة تجمع بساطة رمز مكافحة التصيّد للمستخدم مع صلابة التشفير والتحقق البيومتري"
      />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 28 }}>
        {layers.map((l, i) => (
          <FadeSlide key={i} delay={l.delay} direction="up">
            <GlassCard borderColor={l.border} padding="30px 32px" style={{ height: 320, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <IconBadge color={l.iconColor} bg={l.iconBg} size={68}>{l.icon}</IconBadge>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: l.tagColor, marginBottom: 6 }}>{l.tag}</div>
                  <div style={{ fontSize: 25, fontWeight: 800, color: COLORS.ink }}>{l.title}</div>
                </div>
              </div>
              <div style={{ fontSize: 19.5, color: COLORS.muted, lineHeight: 1.6 }}>{l.desc}</div>
            </GlassCard>
          </FadeSlide>
        ))}
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 4: تدفق المستخدم والقنوات (User Flow & Channels)
// ============================================================================
export const Scene04Flow: React.FC = () => {
  const steps = [
    {
      num: "01",
      icon: <KeyRound size={28} />,
      color: COLORS.teal,
      title: "الدخول والإعداد الآمن",
      desc: <>يدخل المستخدم لصفحة الأمان بعد التوثيق المزدوج (<Ltr mono>+213</Ltr> والبريد) لتفعيل رمز مكافحة التصيّد.</>,
      delay: 14,
    },
    {
      num: "02",
      icon: <ShieldCheck size={28} />,
      color: COLORS.aqua,
      title: "اختيار الرمز والمعاينة الحية",
      desc: <>إدخال <Ltr>6–12</Ltr> حرفاً/رقماً (بلا مسافات) مع فحص القوة ومعاينة فورية لشكل الرسالة.</>,
      delay: 32,
    },
    {
      num: "03",
      icon: <CheckCircle2 size={28} />,
      color: COLORS.success,
      title: "التضمين الآلي والتحقق",
      desc: <>تشفير الرمز بـ <Ltr mono>AES-256-GCM</Ltr> وتضمينه تلقائياً في كل اتصال رسمي للتحقق الفوري.</>,
      delay: 50,
    },
  ];

  const channels = [
    {
      icon: <Smartphone size={24} />,
      title: <>الرسائل النصية (<Ltr>SMS</Ltr>)</>,
      sample: <>«رمزك الأمني: <Ltr mono bold color={COLORS.aqua}>ABC123</Ltr> — هذه الرسالة رسمية من منصتنا.»</>,
      note: "يظهر في السطر الأول مباشرة قبل أي رابط أو مبلغ.",
      delay: 72,
    },
    {
      icon: <Mail size={24} />,
      title: <>البريد الإلكتروني (<Ltr>Email</Ltr>)</>,
      sample: <>ترويسة البريد: [اسم المرسل الرسمي | الرمز: <Ltr mono bold color={COLORS.aqua}>ABC123</Ltr>]</>,
      note: "مدمج في الترويسة بجانب عنوان الدعم الموثق.",
      delay: 86,
    },
    {
      icon: <Zap size={24} />,
      title: <>إشعارات التطبيق (<Ltr>App Push</Ltr>)</>,
      sample: <>تنبيه دفع موثق • رمز الأمان: <Ltr mono bold color={COLORS.aqua}>ABC123</Ltr></>,
      note: "يظهر بخط بارز أسفل عنوان الإشعار لسرعة التحقق.",
      delay: 100,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title="تجربة المستخدم: إنشاء الرمز وظهوره عبر كافة القنوات"
        subtitle="عملية بسيطة من 3 خطوات بلا معدات إضافية، مع تضمين آلي موحّد يزيل العبء المعرفي عن العميل"
      />

      {/* Top Row: 3 RTL Steps */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 28, marginBottom: 34 }}>
        {steps.map((st, i) => (
          <FadeSlide key={i} delay={st.delay} direction="up">
            <GlassCard borderColor={COLORS.borderBright} padding="26px 28px" style={{ height: 270, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                <IconBadge color={st.color} size={60}>{st.icon}</IconBadge>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: COLORS.aqua }}>الخطوة <Ltr mono>{st.num}</Ltr></div>
                  <div style={{ fontSize: 23, fontWeight: 800, color: COLORS.ink, marginTop: 4 }}>{st.title}</div>
                </div>
              </div>
              <div style={{ fontSize: 18.5, color: COLORS.muted, lineHeight: 1.55 }}>{st.desc}</div>
            </GlassCard>
          </FadeSlide>
        ))}
      </div>

      {/* Bottom Row: 3 Channel Previews */}
      <FadeSlide delay={66} direction="up">
        <div style={{ fontSize: 21, fontWeight: 700, color: COLORS.ink, marginBottom: 16 }}>
          أمثلة ظهور الرمز في مواضع ثابتة عبر قنوات الاتصال الرسمية:
        </div>
      </FadeSlide>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 28 }}>
        {channels.map((ch, i) => (
          <FadeSlide key={i} delay={ch.delay} direction="up">
            <GlassCard borderColor={COLORS.border} bg={COLORS.elevatedGlass} padding="22px 24px" style={{ height: 255, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <IconBadge color={COLORS.aqua} size={48}>{ch.icon}</IconBadge>
                <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.aqua }}>{ch.title}</div>
              </div>
              <div style={{ background: COLORS.bg, border: `1px solid ${COLORS.teal}`, borderRadius: 14, padding: "14px 16px", fontSize: 16.5, fontWeight: 700, color: COLORS.ink, lineHeight: 1.45 }}>
                {ch.sample}
              </div>
              <div style={{ fontSize: 15.5, color: COLORS.muted }}>{ch.note}</div>
            </GlassCard>
          </FadeSlide>
        ))}
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 5: استعراض الواجهات الزجاجية (Glassmorphism SaaS Showcase)
// ============================================================================
export const Scene05Glassmorphism: React.FC = () => {
  const navItems = [
    { label: "رمز الأمان الشامل", active: true },
    { label: "درع البطاقة الذهبية", active: false },
    { label: "دليل 16 بنكاً جزائرياً", active: false },
    { label: "المتجر والدفع البيومتري", active: false },
    { label: "محاكي الهاتف الفوري", active: false },
    { label: "بوابة المطورين API", active: false },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title={<>تجربة <Ltr>SaaS</Ltr> الزجاجية: نظام التصميم السيادي (<Ltr>Telemetry Vault</Ltr>)</>}
        subtitle={<>معمارية مكانية من منطقتين (<Ltr>Two-Zone Command Architecture</Ltr>) بلغة بصرية مصرفية داكنة ودعم <Ltr>RTL</Ltr> أصيل</>}
      />

      <div style={{ display: "grid", gridTemplateColumns: "1.85fr 1fr", gap: 32, alignItems: "stretch" }}>
        {/* Right: Authentic Glassmorphic SaaS Window Mockup */}
        <FadeSlide delay={12} direction="right">
          <GlassCard borderColor={COLORS.borderBright} bg="rgba(2, 12, 18, 0.94)" padding={24} radius={24} style={{ height: 670, display: "flex", gap: 22 }}>
            {/* Glassmorphic Command Sidebar (RTL inline-start = Right!) */}
            <GlassCard borderColor={COLORS.teal} bg={COLORS.surfaceGlass} padding="20px 16px" radius={18} style={{ width: 280, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ textAlign: "center", fontSize: 22, fontWeight: 800, color: COLORS.teal, marginBottom: 20 }}>
                  <Ltr bold>ShieldCode</Ltr>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {navItems.map((item, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "12px 14px",
                        borderRadius: 12,
                        background: item.active ? COLORS.elevated : "rgba(2,12,18,0.65)",
                        border: `1px solid ${item.active ? COLORS.teal : COLORS.border}`,
                        fontSize: 16,
                        fontWeight: item.active ? 700 : 500,
                        color: item.active ? COLORS.ink : COLORS.muted,
                      }}
                    >
                      {item.label}
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ textAlign: "center", fontSize: 15, fontWeight: 700, color: COLORS.success, padding: "10px 0", borderTop: `1px solid ${COLORS.border}` }}>
                جلسة موثقة <Ltr mono>+213</Ltr> ✓
              </div>
            </GlassCard>

            {/* Main Interactive Workspace Stage */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
              <GlassCard borderColor={COLORS.border} padding="14px 20px" radius={14}>
                <div style={{ fontSize: 16.5, fontWeight: 700, color: COLORS.aqua }}>
                  التشفير نشط <Ltr mono>AES-256-GCM</Ltr> • التبديل الفوري: العرض الشامل / تركيز القسم
                </div>
              </GlassCard>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, flex: 1 }}>
                {/* Edahabia Card Shield */}
                <GlassCard borderColor={COLORS.gold} bg="rgba(36, 26, 9, 0.88)" padding="22px 24px" radius={18} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.goldSoft }}>درع البطاقة الذهبية</div>
                  <div dir="ltr" style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 800, color: COLORS.ink, textAlign: "center", padding: "14px 0", letterSpacing: "0.06em" }}>
                    6280 •••• •••• 4821
                  </div>
                  <div style={{ fontSize: 15.5, color: COLORS.muted, lineHeight: 1.5 }}>
                    فهرسة عمياء <Ltr mono>HMAC-SHA256</Ltr>
                    <br />
                    بدون تخزين <Ltr mono>PAN</Ltr> أو <Ltr mono>CVV2</Ltr>
                  </div>
                </GlassCard>

                {/* Biometric Checkout Modal */}
                <GlassCard borderColor={COLORS.aqua} bg={COLORS.elevatedGlass} padding="22px 24px" radius={18} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.aqua }}>الدفع البيومتري الحي</div>
                  <div style={{ fontSize: 16.5, color: COLORS.ink, lineHeight: 1.85 }}>
                    1. اختيار الوسيلة (الذهبية / <Ltr>CIB</Ltr>)
                    <br />
                    2. سيلفي حي عبر <Ltr>WebRTC</Ltr>
                    <br />
                    3. تأكيد رمز الأمان السري
                  </div>
                </GlassCard>
              </div>

              <GlassCard borderColor={COLORS.borderBright} padding="22px 24px" radius={18}>
                <div style={{ fontSize: 19, fontWeight: 800, color: COLORS.teal, marginBottom: 8 }}>
                  محاكي الهاتف الفوري وختم الرسائل (<Ltr>Live Telemetry Simulator</Ltr>)
                </div>
                <div style={{ fontSize: 16.5, color: COLORS.muted, lineHeight: 1.6 }}>
                  معاينة فورية لرسائل البنوك والمتاجر قبل الإرسال • التحقق من أرقام <Ltr mono>RIP/RIB</Ltr> ذات 20 رقماً بخوارزمية <Ltr>Modulo 97</Ltr> • انتقال دائري سلس عبر <Ltr>View Transitions API</Ltr>.
                </div>
              </GlassCard>
            </div>
          </GlassCard>
        </FadeSlide>

        {/* Left: 3 Animated UX Engineering Quality Cards */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 22 }}>
          <FadeSlide delay={34} direction="left">
            <GlassCard borderColor={COLORS.success} padding="24px 26px" style={{ height: 208 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <AnimatedCounter target={19} suffix="/20" delay={38} fontSize={44} color={COLORS.success} />
                <IconBadge color={COLORS.success} bg={COLORS.successBg} size={54}><CheckCircle2 size={26} /></IconBadge>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink, marginBottom: 6 }}>تقييم فحص <Ltr>Impeccable UX</Ltr></div>
              <div style={{ fontSize: 15.5, color: COLORS.muted, lineHeight: 1.45 }}>
                تباين يتجاوز <Ltr mono>15:1</Ltr> (<Ltr>WCAG AA</Ltr>)، وأهداف لمس <Ltr mono>≥44px</Ltr>، وأرقام <Ltr mono>tabular-nums</Ltr>.
              </div>
            </GlassCard>
          </FadeSlide>

          <FadeSlide delay={52} direction="left">
            <GlassCard borderColor={COLORS.aqua} padding="24px 26px" style={{ height: 208 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <AnimatedCounter target={120} prefix="60–" suffix=" fps" delay={56} fontSize={38} color={COLORS.aqua} />
                <IconBadge color={COLORS.aqua} size={54}><Zap size={26} /></IconBadge>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink, marginBottom: 6 }}>أداء مسرّع بالـ <Ltr>GPU</Ltr></div>
              <div style={{ fontSize: 15.5, color: COLORS.muted, lineHeight: 1.45 }}>
                حركات <Ltr mono>transform/opacity</Ltr> خالصة بلا <Ltr>Layout Reflow</Ltr> وتحميل كسول عبر <Ltr mono>next/dynamic</Ltr>.
              </div>
            </GlassCard>
          </FadeSlide>

          <FadeSlide delay={70} direction="left">
            <GlassCard borderColor={COLORS.teal} padding="24px 26px" style={{ height: 208 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                <Ltr bold color={COLORS.teal}><span style={{ fontSize: 36, fontWeight: 800 }}>RTL / LTR</span></Ltr>
                <IconBadge color={COLORS.teal} size={54}><Layers size={26} /></IconBadge>
              </div>
              <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink, marginBottom: 6 }}>ثنائية لغة أصيلة</div>
              <div style={{ fontSize: 15.5, color: COLORS.muted, lineHeight: 1.45 }}>
                عزل ذكي للأرقام المالية (<Ltr mono>+213</Ltr> و <Ltr mono>RIP/RIB</Ltr>) بـ <Ltr mono>dir=&quot;ltr&quot;</Ltr> داخل واجهة عربية بخط <Ltr>Cairo</Ltr>.
              </div>
            </GlassCard>
          </FadeSlide>
        </div>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 6: المعمارية التقنية المزدوجة (Dual-Engine Architecture + Glow Pulse)
// ============================================================================
export const Scene06Architecture: React.FC = () => {
  const frame = useCurrentFrame();

  const layers = [
    {
      icon: <Layers size={28} />,
      border: COLORS.aqua,
      name: "طبقة الواجهة الأمامية",
      subName: "Frontend SaaS",
      tech: "Next.js 16 (App Router + Turbopack)  •  React 19.2  •  TypeScript 5 Strict  •  Tailwind CSS v4",
      role: <>إدارة الجلسات عبر الوسيط <Ltr mono>proxy.ts</Ltr>، تقديم <Ltr bold>27+</Ltr> مساراً، التقاط السيلفي بـ <Ltr>WebRTC</Ltr>، وودجت الشركاء القابل للتضمين.</>,
      delay: 12,
      pulseStart: 45,
    },
    {
      icon: <Cpu size={28} />,
      border: COLORS.teal,
      name: "نواة الخزنة السيادية",
      subName: "Rust Vault Core",
      tech: "Rust 2021 (#!forbid(unsafe_code))  •  Axum 0.7  •  Tokio Async  •  Tower-HTTP  •  OpenAPI 3.1",
      role: "خادم عالي الأداء وعديم الأعطال الذاكرية يعالج التشفير، وتحديد المعدل متعدد المستويات، وحجب الرؤوس الحساسة من السجلات.",
      delay: 30,
      pulseStart: 105,
    },
    {
      icon: <Lock size={28} />,
      border: COLORS.cyan,
      name: "محرك التشفير والذاكرة",
      subName: "Crypto Engine",
      tech: "AES-256-GCM (AEAD)  •  HKDF-SHA256  •  HMAC-SHA256  •  Argon2id  •  Zeroize / Secrecy",
      role: <>اشتقاق مفتاح <Ltr mono>DEK</Ltr> فريد لكل حساب مع <Ltr mono>AAD (50B)</Ltr> و <Ltr mono>96-bit Nonce</Ltr>، ومسح فوري للأسرار من الذاكرة (<Ltr mono>RAM</Ltr>).</>,
      delay: 48,
      pulseStart: 165,
    },
    {
      icon: <Database size={28} />,
      border: COLORS.success,
      name: "البيانات والامتثال",
      subName: "Supabase + RLS",
      tech: "Supabase PostgreSQL 15+  •  Row-Level Security (RLS)  •  SQLx Async Pool  •  Sandbox Fallback",
      role: <>عزل كامل للمستأجرين والمؤسسات المالية الـ <Ltr bold>16</Ltr>، حفظ بصمات مفاتيح <Ltr>API</Ltr> بـ <Ltr mono>SHA-256</Ltr>، وتبديل تلقائي ذكي للوضع الاحتياطي.</>,
      delay: 66,
      pulseStart: 225,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title={<>المعمارية التقنية المزدوجة: واجهة <Ltr>Next.js 16</Ltr> + نواة <Ltr>Rust / Axum</Ltr></>}
        subtitle="فصل معماري صارم بين طبقة تجربة المستخدم السريعة ونواة الخزنة المشفرة المصممة بمعايير البنوك"
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        {layers.map((al, i) => {
          // Sequential illumination / typing reveal across the 4 architecture tiers!
          const isIlluminated = frame >= al.pulseStart && frame <= al.pulseStart + 70;
          const typedChars = Math.floor(
            interpolate(frame, [al.delay + 8, al.delay + 48], [0, al.tech.length], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          );
          const visibleTech = al.tech.slice(0, typedChars);

          return (
            <FadeSlide key={i} delay={al.delay} direction="right">
              <GlassCard
                borderColor={isIlluminated ? COLORS.aqua : al.border}
                glow={isIlluminated}
                padding="18px 24px"
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                  height: 150,
                  background: isIlluminated ? "rgba(11, 46, 56, 0.92)" : COLORS.surfaceGlass,
                }}
              >
                {/* Right Layer Badge */}
                <div
                  style={{
                    width: 340,
                    minWidth: 340,
                    height: 108,
                    borderRadius: 16,
                    background: COLORS.elevated,
                    border: `1.5px solid ${al.border}`,
                    padding: "0 20px",
                    display: "flex",
                    alignItems: "center",
                    gap: 16,
                  }}
                >
                  <IconBadge color={al.border} size={58}>{al.icon}</IconBadge>
                  <div>
                    <div style={{ fontSize: 20, fontWeight: 800, color: COLORS.ink }}>{al.name}</div>
                    <div dir="ltr" style={{ fontSize: 15, fontWeight: 700, color: COLORS.aqua, marginTop: 3 }}>{al.subName}</div>
                  </div>
                </div>

                {/* Left Tech Stack (Typing Effect) + Role */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                  <div
                    dir="ltr"
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 18,
                      fontWeight: 700,
                      color: COLORS.aqua,
                      textAlign: "right",
                      minHeight: 28,
                    }}
                  >
                    {visibleTech}
                    {typedChars < al.tech.length && typedChars > 0 ? "▌" : ""}
                  </div>
                  <div style={{ fontSize: 18.5, color: COLORS.muted, lineHeight: 1.5 }}>{al.role}</div>
                </div>
              </GlassCard>
            </FadeSlide>
          );
        })}
      </div>
    </SceneShell>
  );
};
