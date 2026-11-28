import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import {
  BarChart3,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Rocket,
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
// SCENE 7: الأمان السيادي، مصادقة شبكات +213، والقانون 18-07
// ============================================================================
export const Scene07Security: React.FC = () => {
  const pillars = [
    {
      icon: <Globe size={28} />,
      border: COLORS.aqua,
      title: <>السيادة الجغرافية (قانون <Ltr bold>18-07</Ltr>)</>,
      desc: <>حارس جغرافي محلي <Ltr mono>AlgerianGeoIpEnforcer</Ltr> يعتمد قاعدة <Ltr mono>MaxMind .mmdb</Ltr> داخلية لحصر الوصول في النطاق الجزائري (<Ltr mono>DZ</Ltr>) دون تسريب أي <Ltr mono>IP</Ltr>.</>,
      delay: 14,
    },
    {
      icon: <Lock size={28} />,
      border: COLORS.teal,
      title: "تطهير الذاكرة والتشفير المعزول",
      desc: <>مفتاح <Ltr mono>DEK</Ltr> مشتق لكل مستخدم عبر <Ltr mono>HKDF-SHA256</Ltr>، وتغليف الأسرار بـ <Ltr mono>ZeroizeOnDrop</Ltr> لمسحها بالبايت الصفري من <Ltr mono>RAM</Ltr> فور الانتهاء.</>,
      delay: 28,
    },
    {
      icon: <ShieldCheck size={28} />,
      border: COLORS.cyan,
      title: <>حماية ضد إغراق <Ltr>SMS</Ltr> (<Ltr>Rate Limiting</Ltr>)</>,
      desc: <>محدّد معدل صارم في <Ltr>Axum</Ltr>: حد أقصى <Ltr bold>2</Ltr> طلب <Ltr>OTP</Ltr> كل <Ltr bold>60</Ltr> ثانية، و <Ltr bold>5</Ltr> محاولات تحقق، و <Ltr bold>20</Ltr> فحص رابط لمنع استنزاف الرصيد.</>,
      delay: 42,
    },
    {
      icon: <Database size={28} />,
      border: COLORS.success,
      title: <>عزل <Ltr>Supabase RLS</Ltr> ورؤوس الأمان</>,
      desc: <>سياسات <Ltr>Row-Level Security</Ltr> لعزل كل مؤسسة مالية، مع تفعيل <Ltr mono>HSTS</Ltr> و <Ltr mono>X-Frame-Options</Ltr> و <Ltr mono>Permissions-Policy: camera=(self)</Ltr>.</>,
      delay: 56,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title={<>الأمان السيادي، مصادقة شبكات <Ltr mono>+213</Ltr>، والامتثال للقانون <Ltr>18-07</Ltr></>}
        subtitle={<>ضوابط هندسية صارمة تحمي بيانات المواطن الجزائري وتمنع هجمات استنزاف رسائل الـ <Ltr>OTP</Ltr> والتصيد</>}
      />

      <div style={{ display: "grid", gridTemplateColumns: "1.55fr 1fr", gap: 32, alignItems: "stretch" }}>
        {/* Right: 2x2 Security Pillars */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
          {pillars.map((p, i) => (
            <FadeSlide key={i} delay={p.delay} direction="up">
              <GlassCard borderColor={p.border} padding="24px 26px" style={{ height: 320, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <IconBadge color={p.border} size={58}>{p.icon}</IconBadge>
                  <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink, lineHeight: 1.3 }}>{p.title}</div>
                </div>
                <div style={{ fontSize: 17.5, color: COLORS.muted, lineHeight: 1.58 }}>{p.desc}</div>
              </GlassCard>
            </FadeSlide>
          ))}
        </div>

        {/* Left: +213 Telecom Dual-OTP Auth Gate Card */}
        <FadeSlide delay={36} direction="left">
          <GlassCard borderColor={COLORS.teal} bg={COLORS.elevatedGlass} padding="30px 28px" glow style={{ height: 662, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
            <IconBadge color={COLORS.aqua} size={78}><Smartphone size={36} /></IconBadge>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: COLORS.ink, marginBottom: 10 }}>
                بوابة التوثيق المزدوج للاتصالات الجزائرية
              </div>
              <div dir="ltr" style={{ fontFamily: FONT_MONO, fontSize: 23, fontWeight: 800, color: COLORS.aqua, letterSpacing: "0.04em" }}>
                +213 [5 / 6 / 7] XX XX XX XX
              </div>
            </div>

            {/* 3 Algerian Telecom Operator Badges */}
            <div style={{ display: "flex", gap: 14, width: "100%", justifyContent: "center" }}>
              {[
                { name: "Mobilis (06)", color: COLORS.success },
                { name: "Djezzy (07)", color: COLORS.danger },
                { name: "Ooredoo (05)", color: COLORS.goldSoft },
              ].map((op, i) => (
                <div
                  key={i}
                  dir="ltr"
                  style={{
                    padding: "8px 16px",
                    borderRadius: 999,
                    backgroundColor: COLORS.bg,
                    border: `1.5px solid ${op.color}`,
                    fontSize: 15,
                    fontWeight: 700,
                    color: COLORS.ink,
                  }}
                >
                  {op.name}
                </div>
              ))}
            </div>

            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 14, fontSize: 18, color: COLORS.muted, lineHeight: 1.55 }}>
              <div>1. توليد رمزي <Ltr>OTP</Ltr> (6 أرقام) للبريد والهاتف الجزائري.</div>
              <div>2. مطابقة الرمزين بالزمن الثابت (<Ltr mono>ConstantTimeEq</Ltr>) لمنع هجمات التوقيت.</div>
              <div>3. إصدار جلسة <Ltr mono>HttpOnly Cookie + Bearer JWT</Ltr> بعد نجاح الطرفين.</div>
              <div>4. تسجيل كل محاولة في سجل تدقيق غير قابل للتعديل (<Ltr mono>vault_audit_logs</Ltr>).</div>
            </div>
          </GlassCard>
        </FadeSlide>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 8: التغطية الوظيفية: 27+ مساراً و 16 مؤسسة مالية جزائرية
// ============================================================================
export const Scene08RoutesBanks: React.FC = () => {
  const rows = [
    {
      domain: "واجهات المستخدم",
      count: "9",
      paths: "/ • /vault • /verify\n/go/[hash] • /developer",
      role: <>المنصة الموحدة، الخزنة، الدفع البيومتري، بوابة <Ltr mono>/go/[hash]</Ltr>، المطورين والإدارة</>,
    },
    {
      domain: <>المصادقة والـ <Ltr>OTP</Ltr></>,
      count: "4",
      paths: "/api/v1/auth/register\n/api/v1/auth/verify-otp",
      role: <>التسجيل، التحقق المزدوج (<Ltr mono>+213</Ltr>)، إدارة الجلسة، والتأهيل ذو 5 مراحل</>,
    },
    {
      domain: "الخزنة والبطاقات",
      count: "8",
      paths: "/api/v1/security/code\n/api/v1/cards/edahabia",
      role: <>حفظ وتدوير رمز الأمان، درع الذهبية، فحص <Ltr mono>RIP/RIB</Ltr>، محاكاة <Ltr>SMS</Ltr> والروابط</>,
    },
    {
      domain: <>بوابة <Ltr>B2B</Ltr> والودجت</>,
      count: "7+",
      paths: "/api/v1/institutions/*\n/api/v1/widget/* • /health/db",
      role: <>مفاتيح <Ltr mono>sc_live_</Ltr>، الدفع والتحقق، الودجت المدمج، وفحص صحة <Ltr>Supabase</Ltr></>,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title={<>جاهزية إنتاجية كاملة: تغطية <Ltr bold>27+</Ltr> مساراً و <Ltr bold>16</Ltr> مؤسسة مالية جزائرية</>}
        subtitle={<>بنية <Ltr>API-First</Ltr> متكاملة تجمع بين بوابات المستهلك، لوحة المطورين، ودليل البنوك والحسابات الجزائرية</>}
      />

      <div style={{ display: "grid", gridTemplateColumns: "1.65fr 1fr", gap: 32, alignItems: "stretch" }}>
        {/* Right: Clean RTL Executive Table */}
        <FadeSlide delay={14} direction="right" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 18 }}>
          <GlassCard borderColor={COLORS.borderBright} padding={0} radius={20} style={{ overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
              <thead>
                <tr style={{ backgroundColor: COLORS.tealDeep, color: COLORS.ink, fontSize: 18, fontWeight: 800 }}>
                  <th style={{ padding: "18px 20px", width: "22%" }}>المجال</th>
                  <th style={{ padding: "18px 14px", width: "10%", textAlign: "center" }}>العدد</th>
                  <th style={{ padding: "18px 20px", width: "30%" }}>أبرز المسارات</th>
                  <th style={{ padding: "18px 20px", width: "38%" }}>الوظيفة الأمنية والتجارية</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} style={{ backgroundColor: i % 2 === 0 ? COLORS.surface : COLORS.elevated, borderTop: `1px solid ${COLORS.border}` }}>
                    <td style={{ padding: "20px", fontSize: 18, fontWeight: 800, color: COLORS.ink }}>{r.domain}</td>
                    <td style={{ padding: "20px 14px", fontSize: 22, fontWeight: 800, color: COLORS.aqua, textAlign: "center" }}><Ltr mono>{r.count}</Ltr></td>
                    <td dir="ltr" style={{ padding: "20px", fontFamily: FONT_MONO, fontSize: 14.5, color: COLORS.aqua, whiteSpace: "pre-line", textAlign: "left", lineHeight: 1.5 }}>{r.paths}</td>
                    <td style={{ padding: "20px", fontSize: 16.5, color: COLORS.muted, lineHeight: 1.5 }}>{r.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </GlassCard>

          <GlassCard borderColor={COLORS.teal} padding="16px 24px" radius={16} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 17.5, fontWeight: 700, color: COLORS.success }}>
              الحالة الإنتاجية: <Ltr bold>0</Ltr> أخطاء <Ltr>TypeScript</Ltr> • <Ltr bold>0</Ltr> تحذيرات بناء <Ltr>Turbopack</Ltr> • توثيق <Ltr>OpenAPI 3.1</Ltr> حي في <Ltr mono>/api/docs</Ltr>
            </div>
          </GlassCard>
        </FadeSlide>

        {/* Left: 16 Algerian Financial Institutions Card */}
        <FadeSlide delay={36} direction="left">
          <GlassCard borderColor={COLORS.borderBright} padding="26px 28px" style={{ height: 662, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
              <IconBadge color={COLORS.teal} size={62}><Building2 size={30} /></IconBadge>
              <div>
                <div style={{ fontSize: 25, fontWeight: 800, color: COLORS.ink }}><AnimatedCounter target={16} delay={40} fontSize={28} color={COLORS.aqua} /> مؤسسة مالية جزائرية</div>
                <div style={{ fontSize: 16, color: COLORS.muted }}>دليل متكامل مع فحص رياضي <Ltr>Modulo 97</Ltr></div>
              </div>
            </div>

            {/* Algérie Poste Gold Highlight */}
            <GlassCard borderColor={COLORS.gold} bg="rgba(36, 26, 9, 0.9)" padding="18px 20px" radius={16}>
              <div style={{ fontSize: 19, fontWeight: 800, color: COLORS.goldSoft, marginBottom: 6 }}>
                بريد الجزائر <Ltr>Algérie Poste (007)</Ltr>
              </div>
              <div style={{ fontSize: 15.5, color: COLORS.ink, lineHeight: 1.45 }}>
                دعم كامل للبطاقة الذهبية (<Ltr mono>BIN 6280</Ltr>) وحسابات <Ltr mono>RIP (00799999)</Ltr>
              </div>
            </GlassCard>

            {/* 6 Public Banks */}
            <GlassCard borderColor={COLORS.border} bg={COLORS.elevatedGlass} padding="18px 20px" radius={16}>
              <div style={{ fontSize: 18, fontWeight: 800, color: COLORS.aqua, marginBottom: 8 }}>البنوك العمومية الستة (6 بنوك)</div>
              <div dir="ltr" style={{ fontSize: 16, color: COLORS.ink, lineHeight: 1.6, textAlign: "right" }}>
                BNA (001) • BEA (002) • BADR (003)
                <br />
                CPA (004) • CNEP (005) • BDL (006)
              </div>
            </GlassCard>

            {/* 9 Private & Islamic Banks */}
            <GlassCard borderColor={COLORS.border} bg={COLORS.elevatedGlass} padding="18px 20px" radius={16}>
              <div style={{ fontSize: 18, fontWeight: 800, color: COLORS.teal, marginBottom: 8 }}>المصارف الخاصة والإسلامية (9 بنوك)</div>
              <div style={{ fontSize: 15.5, color: COLORS.muted, lineHeight: 1.65 }}>
                بنك البركة (<Ltr>029</Ltr>) • مصرف السلام (<Ltr>034</Ltr>) • <Ltr>SGA (021)</Ltr>
                <br />
                <Ltr>BNP Paribas (020) • AGB (027) • Housing (031)</Ltr>
                <br />
                <Ltr>Fransabank (032) • Natixis (026) • Arab Bank (014)</Ltr>
              </div>
            </GlassCard>
          </GlassCard>
        </FadeSlide>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 9: حالات الاستخدام وسيناريوهات صدّ التهديدات
// ============================================================================
export const Scene09UseCases: React.FC = () => {
  const topCases = [
    { icon: <CreditCard size={26} />, border: COLORS.gold, iconColor: COLORS.goldSoft, iconBg: "rgba(36, 26, 9, 0.9)", title: "تأكيدات التحويلات والدفع", desc: <>دمغ إشعارات الدفع بالذهبية و <Ltr>CIB</Ltr> قبل خصم أي مبلغ مع التحقق البيومتري.</>, delay: 14 },
    { icon: <Lock size={26} />, border: COLORS.teal, iconColor: COLORS.teal, iconBg: COLORS.elevated, title: "تنبيهات تسجيل الدخول", desc: "تأكيد صدور تنبيهات الدخول الجديد أو تغيير كلمة المرور من المنصة الرسمية.", delay: 26 },
    { icon: <Mail size={26} />, border: COLORS.aqua, iconColor: COLORS.aqua, iconBg: COLORS.elevated, title: "ردود دعم العملاء", desc: "إثبات هوية فريق الدعم في رسائل البريد والردود الحساسة لمنع الهندسة الاجتماعية.", delay: 38 },
  ];

  const midCases = [
    {
      icon: <Rocket size={26} />,
      border: COLORS.cyan,
      title: <>إشعارات توصيل الطرود والتجارة الإلكترونية (<Ltr>Mawthouq / DzExpress</Ltr>)</>,
      desc: <>تغليف روابط تتبع الطرود والدفع عند الاستلام عبر بوابة <Ltr mono>/go/[hash]</Ltr> المدموغة برمز العميل لإحباط رسائل التوصيل المزيفة.</>,
      delay: 52,
    },
    {
      icon: <Smartphone size={26} />,
      border: COLORS.teal,
      title: "التحقق عبر قنوات الطرف الثالث والودجت المدمج",
      desc: <>تمكين المتاجر والشركاء من عرض ختم الأمان الشخصي للعميل مباشرة داخل صفحاتهم عبر <Ltr mono>shieldcode-widget.js</Ltr>.</>,
      delay: 64,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title="حالات الاستخدام وسيناريوهات صدّ التهديدات الميدانية"
        subtitle="رمز الأمان الشخصي يعمل كدرع مركزي موحّد يحمي كافة نقاط التماس بين المؤسسة والعميل"
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 24 }}>
          {topCases.map((uc, i) => (
            <FadeSlide key={i} delay={uc.delay} direction="up">
              <GlassCard borderColor={uc.border} padding="24px 26px" style={{ height: 220, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <IconBadge color={uc.iconColor} bg={uc.iconBg} size={56}>{uc.icon}</IconBadge>
                  <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink }}>{uc.title}</div>
                </div>
                <div style={{ fontSize: 17.5, color: COLORS.muted, lineHeight: 1.55 }}>{uc.desc}</div>
              </GlassCard>
            </FadeSlide>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
          {midCases.map((uc, i) => (
            <FadeSlide key={i} delay={uc.delay} direction="up">
              <GlassCard borderColor={uc.border} padding="24px 28px" style={{ height: 215, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                  <IconBadge color={uc.border} size={56}>{uc.icon}</IconBadge>
                  <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink }}>{uc.title}</div>
                </div>
                <div style={{ fontSize: 18, color: COLORS.muted, lineHeight: 1.55 }}>{uc.desc}</div>
              </GlassCard>
            </FadeSlide>
          ))}
        </div>

        <FadeSlide delay={82} direction="up">
          <GlassCard borderColor={COLORS.borderBright} bg={COLORS.elevatedGlass} padding="24px 32px" glow>
            <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.aqua, marginBottom: 8 }}>معادلة صدّ التهديد:</div>
            <div style={{ fontSize: 19.5, color: COLORS.ink, lineHeight: 1.6 }}>
              المهاجمون يرسلون رسائل بدون رمز أو برموز عشوائية مزيفة <strong style={{ color: COLORS.teal }}>◄</strong> يلاحظ المستخدم غياب رمزه السري فوراً ويتجاهل الرابط <strong style={{ color: COLORS.teal }}>◄</strong> سجل التدقيق يرصد أي محاولة تغيير غير متوقعة ويرسل تنبيهاً أمنياً لحظياً.
            </div>
          </GlassCard>
        </FadeSlide>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 10: مؤشرات الأداء المستهدفة وقياس الأثر (Animated KPIs + Bar Chart)
// ============================================================================
export const Scene10KPIs: React.FC = () => {
  const frame = useCurrentFrame();

  const kpis = [
    { val: 90, color: COLORS.teal, title: "معدل فهم المستخدم", desc: "90% من المستخدمين يستوعبون وظيفة الرمز بعد عرض توضيحي قصير (30 ثانية).", delay: 14 },
    { val: 70, color: COLORS.aqua, title: "معدل التحقق الفعلي", desc: "70% من المستخدمين يتحققون من وجود الرمز قبل اتخاذ إجراء مالي خلال أول 3 أشهر.", delay: 28 },
    { val: 50, color: COLORS.success, title: "انخفاض التصيّد الناجح", desc: "خفض نسبة الاحتيال المرتبط بالرسائل إلى النصف في نطاق الاختبار التجريبي الأولي.", delay: 42 },
  ];

  const bars = [
    { label: "استيعاب المستخدم للدرع", val: 90, color: COLORS.teal, delay: 48 },
    { label: "التحقق الفعلي (3 أشهر)", val: 70, color: COLORS.aqua, delay: 62 },
    { label: "خفض التصيّد الناجح", val: 50, color: COLORS.success, delay: 76 },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title={<>مؤشرات الأداء المستهدفة وقياس الأثر الأمني (<Ltr>KPIs</Ltr>)</>}
        subtitle={<>أهداف قابلة للقياس في المرحلة التجريبية (<Ltr>Pilot</Ltr>) مدعومة باختبارات <Ltr>A/B</Ltr> ومراقبة مستمرة لمعدلات الاحتيال</>}
      />

      {/* Top Row: 3 Giant Animated KPI Counters */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 28, marginBottom: 30 }}>
        {kpis.map((k, i) => (
          <FadeSlide key={i} delay={k.delay} direction="up">
            <GlassCard borderColor={k.color} padding="28px 26px" glow style={{ height: 270, textAlign: "center", display: "flex", flexDirection: "column", justifyContent: "space-between", alignItems: "center" }}>
              <AnimatedCounter target={k.val} suffix="%" delay={k.delay + 6} durationFrames={70} color={k.color} fontSize={78} />
              <div style={{ fontSize: 23, fontWeight: 800, color: COLORS.ink }}>{k.title}</div>
              <div style={{ fontSize: 16.5, color: COLORS.muted, lineHeight: 1.45 }}>{k.desc}</div>
            </GlassCard>
          </FadeSlide>
        ))}
      </div>

      {/* Bottom Row: Methodology Card + Animated Horizontal Bar Chart */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.65fr", gap: 28 }}>
        <FadeSlide delay={54} direction="right">
          <GlassCard borderColor={COLORS.border} bg={COLORS.elevatedGlass} padding="26px 28px" style={{ height: 356, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <IconBadge color={COLORS.aqua} size={56}><BarChart3 size={26} /></IconBadge>
              <div style={{ fontSize: 22, fontWeight: 800, color: COLORS.ink }}>منهجية القياس والتحسين المستمر</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 17.5, color: COLORS.muted, lineHeight: 1.55 }}>
              <div>• اختبارات <Ltr>A/B</Ltr> على قوالب الرسائل لتحديد أوضح موضع للرمز.</div>
              <div>• تتبع استبيانات التعلّم وسرعة التعرف البصري لدى المستخدمين.</div>
              <div>• مراقبة لحظية لمحاولات الاحتيال المبلّغ عنها عبر لوحة <Ltr mono>/admin</Ltr>.</div>
              <div>• تقارير تدقيق دورية (<Ltr mono>vault_audit_logs</Ltr>) للشركاء والبنوك.</div>
            </div>
          </GlassCard>
        </FadeSlide>

        <FadeSlide delay={48} direction="left">
          <GlassCard borderColor={COLORS.borderBright} padding="28px 34px" style={{ height: 356, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink, textAlign: "center" }}>
              مؤشرات الأداء المستهدفة للمرحلة التجريبية (<Ltr>%</Ltr>)
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 30 }}>
              {bars.map((b, i) => {
                const progress = interpolate(frame, [b.delay, b.delay + 55], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const eased = 1 - Math.pow(1 - progress, 3);
                const widthPct = b.val * eased;

                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 20 }}>
                    <div style={{ width: 250, fontSize: 18, fontWeight: 700, color: COLORS.ink }}>{b.label}</div>
                    <div style={{ flex: 1, height: 36, backgroundColor: "rgba(19, 60, 72, 0.45)", borderRadius: 10, overflow: "hidden", position: "relative" }}>
                      <div
                        style={{
                          width: `${widthPct}%`,
                          height: "100%",
                          background: `linear-gradient(270deg, ${b.color} 0%, ${COLORS.tealDeep} 100%)`,
                          borderRadius: 10,
                          boxShadow: `0 0 18px ${b.color}55`,
                        }}
                      />
                    </div>
                    <div dir="ltr" style={{ width: 70, fontFamily: FONT_MONO, fontSize: 22, fontWeight: 800, color: b.color, textAlign: "left" }}>
                      {Math.round(widthPct)}%
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </FadeSlide>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 11: نموذج العمل والمزايا التنافسية (Business Model & Moat)
// ============================================================================
export const Scene11Business: React.FC = () => {
  const tiers = [
    {
      border: COLORS.teal,
      tag: <><Ltr bold>B2B</Ltr> • البنوك والمؤسسات المالية</>,
      tagColor: COLORS.aqua,
      title: <>ترخيص واجهات <Ltr>API</Ltr> ومفاتيح الإنتاج (<Ltr mono>sc_live_</Ltr>)</>,
      desc: <>اشتراك مؤسسي سنوي + تسعير حسب حجم رسائل الدمغ (<Ltr>Pay-per-Stamp</Ltr>) مع استضافة سيادية متوافقة مع القانون <Ltr>18-07</Ltr>.</>,
      delay: 14,
    },
    {
      border: COLORS.aqua,
      tag: <><Ltr bold>B2B2C</Ltr> • المتاجر وشركات التوصيل</>,
      tagColor: COLORS.aqua,
      title: "باقات المتاجر الإلكترونية ومنصات التوصيل",
      desc: <>اشتراك شهري (<Ltr>SaaS</Ltr>) لدمج ودجت الحماية (<Ltr mono>shieldcode-widget.js</Ltr>) وبوابة الروابط <Ltr mono>/go/[hash]</Ltr> والدفع البيومتري.</>,
      delay: 30,
    },
    {
      border: COLORS.gold,
      tag: <><Ltr bold>B2C</Ltr> • حاملو الذهبية و <Ltr>CIB</Ltr></>,
      tagColor: COLORS.goldSoft,
      title: "حماية مجانية للمستهلك + باقة بريميوم",
      desc: "تفعيل مجاني لرمز مكافحة التصيد لبناء قاعدة مستخدمين واسعة، مع مزايا متقدمة لمراقبة البطاقات المتعددة والتنبيهات الفورية.",
      delay: 46,
    },
  ];

  const moats = [
    { icon: <Zap size={28} />, color: COLORS.aqua, title: "تكلفة تنفيذ منخفضة", desc: <>حل برمجي خالص لا يتطلب أجهزة <Ltr>Tokens</Ltr> أو تغييرات مكلفة على البنية البنكية القائمة.</>, delay: 22 },
    { icon: <ShieldCheck size={28} />, color: COLORS.teal, title: <>سيادة وامتثال <Ltr>100%</Ltr></>, desc: <>مصمم خصيصاً لقانون <Ltr>18-07</Ltr>، وشبكات <Ltr mono>+213</Ltr>، وبريد الجزائر (<Ltr mono>BIN 6280</Ltr>).</>, delay: 36 },
    { icon: <CheckCircle2 size={28} />, color: COLORS.success, title: "تعزيز ثقة العملاء", desc: "تجربة أمان مرئية وسهلة الفهم ترفع ولاء العملاء وتميّز خدمات المؤسسة الشريكة.", delay: 50 },
    { icon: <KeyRound size={28} />, color: COLORS.teal, title: "تكامل فوري للمطورين", desc: <>بوابة <Ltr mono>/developer</Ltr> وودجت جاهز ومستندات <Ltr>OpenAPI 3.1</Ltr> لتقليص الربط من شهور إلى أيام.</>, delay: 64 },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title={<>نموذج العمل (<Ltr>B2B2C</Ltr>) والمزايا التنافسية المستدامة</>}
        subtitle="إيرادات متكررة عالية الهامش بفضل التكلفة التشغيلية المنخفضة وغياب الحاجة لأي أجهزة إضافية"
      />

      <div style={{ display: "grid", gridTemplateColumns: "1.08fr 1fr", gap: 34 }}>
        {/* Right: 3 Revenue Engines */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: COLORS.aqua }}>محركات الإيرادات (3 مسارات متكاملة):</div>
          {tiers.map((tr, i) => (
            <FadeSlide key={i} delay={tr.delay} direction="right">
              <GlassCard borderColor={tr.border} padding="22px 26px" style={{ height: 192, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div style={{ fontSize: 16, fontWeight: 700, color: tr.tagColor }}>{tr.tag}</div>
                <div style={{ fontSize: 22, fontWeight: 800, color: COLORS.ink }}>{tr.title}</div>
                <div style={{ fontSize: 16.8, color: COLORS.muted, lineHeight: 1.5 }}>{tr.desc}</div>
              </GlassCard>
            </FadeSlide>
          ))}
        </div>

        {/* Left: 2x2 Competitive Moat */}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 22, fontWeight: 800, color: COLORS.teal }}>المزايا التنافسية (<Ltr>Why We Win</Ltr>):</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
            {moats.map((m, i) => (
              <FadeSlide key={i} delay={m.delay} direction="up">
                <GlassCard borderColor={COLORS.borderBright} bg={COLORS.elevatedGlass} padding="26px 22px" style={{ height: 298, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between" }}>
                  <IconBadge color={m.color} size={68}>{m.icon}</IconBadge>
                  <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink }}>{m.title}</div>
                  <div style={{ fontSize: 16.5, color: COLORS.muted, lineHeight: 1.55 }}>{m.desc}</div>
                </GlassCard>
              </FadeSlide>
            ))}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};

// ============================================================================
// SCENE 12: خارطة الطريق والتوصيات التنفيذية (Roadmap & Executive CTA)
// ============================================================================
export const Scene12Roadmap: React.FC = () => {
  const phases = [
    {
      num: <>المرحلة 1 • <Ltr>Q1</Ltr></>,
      border: COLORS.teal,
      tag: <>الإطلاق التجريبي (<Ltr>Pilot</Ltr>)</>,
      items: [
        "إطلاق تجريبي لشريحة مستخدمين.",
        <>قوالب <Ltr>SMS/Email</Ltr> قياسية تعرض الرمز في السطر الأول.</>,
        "حملة توعية: فيديو 30 ثانية وإرشادات سريعة.",
      ],
      delay: 14,
    },
    {
      num: <>المرحلة 2 • <Ltr>Q2</Ltr></>,
      border: COLORS.aqua,
      tag: <>التدقيق والدعم (<Ltr>Hardening</Ltr>)</>,
      items: [
        "تفعيل سجلات رصد تغيير الرموز ومنع إساءة الاستخدام.",
        "إطلاق قناة دعم مبسطة لتأكيد مصداقية الرسائل.",
        <>قياس <Ltr>KPIs</Ltr> (90% فهم / 50% خفض تصيّد).</>,
      ],
      delay: 30,
    },
    {
      num: <>المرحلة 3 • <Ltr>Q3</Ltr></>,
      border: COLORS.cyan,
      tag: <>التوسع المصرفي (<Ltr>B2B Scale</Ltr>)</>,
      items: [
        "ربط المتاجر الكبرى وشركات التوصيل عبر الودجت.",
        <>تفعيل مفاتيح <Ltr mono>sc_live_</Ltr> للمؤسسات المالية الـ 16.</>,
        <>توسيع الدفع البيومتري بالبطاقة الذهبية و <Ltr>CIB</Ltr>.</>,
      ],
      delay: 46,
    },
    {
      num: <>المرحلة 4 • <Ltr>Q4+</Ltr></>,
      border: COLORS.gold,
      tag: <>المعيار الوطني (<Ltr>Standard</Ltr>)</>,
      items: [
        <>اعتماد <Ltr>ShieldCode</Ltr> كطبقة أمان قياسية للاتصالات المالية.</>,
        <>شراكات استراتيجية مع بريد الجزائر و <Ltr>GIE Monétique</Ltr>.</>,
        "التوسع الإقليمي في أسواق شمال إفريقيا.",
      ],
      delay: 62,
    },
  ];

  return (
    <SceneShell>
      <SlideHeader
        title="خارطة الطريق التنفيذية والخطوات القادمة"
        subtitle="خطة إطلاق متدرجة تقلّل المخاطر التشغيلية وتحقق نتائج أمنية وتجارية سريعة في السوق الجزائري"
      />

      {/* 4-Phase RTL Timeline */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 22, marginBottom: 30 }}>
        {phases.map((p, i) => (
          <FadeSlide key={i} delay={p.delay} direction="up">
            <GlassCard borderColor={p.border} padding="24px 22px" style={{ height: 420, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div style={{ textAlign: "center" }}>
                <div
                  style={{
                    display: "inline-block",
                    padding: "7px 20px",
                    borderRadius: 999,
                    background: COLORS.elevated,
                    border: `1.5px solid ${p.border}`,
                    color: p.border === COLORS.gold ? COLORS.goldSoft : COLORS.aqua,
                    fontSize: 16,
                    fontWeight: 700,
                    marginBottom: 16,
                  }}
                >
                  {p.num}
                </div>
                <div style={{ fontSize: 21, fontWeight: 800, color: COLORS.ink }}>{p.tag}</div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 16.8, color: COLORS.muted, lineHeight: 1.55 }}>
                {p.items.map((it, j) => (
                  <div key={j}>• {it}</div>
                ))}
              </div>
            </GlassCard>
          </FadeSlide>
        ))}
      </div>

      {/* Executive Closing CTA Banner */}
      <FadeSlide delay={82} direction="up">
        <GlassCard borderColor={COLORS.teal} bg={COLORS.elevatedGlass} padding="26px 34px" glow style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 24, flex: 1 }}>
            <IconBadge color={COLORS.aqua} size={78}><ShieldCheck size={38} /></IconBadge>
            <div>
              <div style={{ fontSize: 26, fontWeight: 800, color: COLORS.ink, marginBottom: 8 }}>
                التنفيذ المبكر مع قياس الأداء يحقق نتائج سريعة ويقلّل المخاطر التشغيلية
              </div>
              <div style={{ fontSize: 18.5, color: COLORS.muted, lineHeight: 1.5 }}>
                ندعو الشركاء المصرفيين والمستثمرين للانضمام إلى المرحلة التجريبية (<Ltr>Pilot Program</Ltr>) وتفعيل الدرع السيادي <Ltr bold color={COLORS.aqua}>ShieldCode &amp; SecurePay</Ltr> لحماية ملايين المعاملات الرقمية في الجزائر.
              </div>
            </div>
          </div>

          <div
            style={{
              padding: "18px 34px",
              borderRadius: 999,
              background: `linear-gradient(135deg, ${COLORS.tealDeep} 0%, ${COLORS.cyan} 100%)`,
              border: `2px solid ${COLORS.aqua}`,
              color: COLORS.white,
              fontSize: 20,
              fontWeight: 800,
              whiteSpace: "nowrap",
              boxShadow: "0 8px 28px rgba(20, 184, 166, 0.4)",
            }}
          >
            ابدأ الشراكة التجريبية الآن
          </div>
        </GlassCard>
      </FadeSlide>
    </SceneShell>
  );
};
