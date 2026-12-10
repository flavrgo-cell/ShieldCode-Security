# SecurePay Gateway - TechStore 🛡️💳

> **Anti-Phishing Payment Verification & Identity Protection System**  
> نظام حماية المدفوعات والتحقق من الهوية ضد التصيد والاحتيال الإلكتروني

---

## 📌 نبذة عن المشروع (Overview)
**SecurePay Gateway** منظومة للتحقق من المعاملات ومكافحة التصيّد. في متجر TechStore، يلزم تسجيل بطاقة مرتبطة بحاملها ثم التحقق من وجه حي مطابق قبل إصدار رمز إلى البريد الموثّق. لا يجري هذا المسار أي خصم مالي.

## 🚀 المميزات الرئيسية (Key Features)
- **درع الوجه للبطاقات:** التسجيل من `/edahabia`، ثم التحقق من الحيوية والمطابقة من `/store`. لا يوجد رفع صور أو موافقة تجريبية داخل مسار الإنتاج.
- **رمز مختوم لمرة واحدة:** يصدر خادميًا بعد المطابقة ويُرسل للبريد الموثّق مع ختم المستخدم وتفاصيل المعاملة. يتحقق النظام من الرمز قبل إصدار إيصال التحقق.
- **التشغيل الآمن:** التحقق الفعلي معطّل حتى ضبط Supabase ومزوّد حيوية مستقل ومزوّد البريد. وضع الكاميرا وصندوق الرسائل التجريبيان محليان فقط.

راجع [دليل درع الوجه: تجربة محلية، ترحيل قاعدة البيانات ومتطلبات الإنتاج](docs/biometric-checkout.md).

---

## 🛠️ التقنيات المستخدمة (Tech Stack)
- **Framework:** Next.js 16 (Turbopack) & React 19
- **Styling:** Tailwind CSS & Radix UI Components
- **Icons:** Lucide React
- **Backend & Database:** Next.js Route Handlers & Supabase SSR Integration
- **Camera API:** HTML5 WebRTC MediaDevices API

---

## 💻 طريقة التثبيت والتشغيل (How to Run)

### 1. استنساخ المشروع
```bash
git clone https://github.com/flavrgo-cell/ShieldCode-Security.git
cd ShieldCode-Security
```

### 2. تثبيت الحزم (باستخدام pnpm أو npm)
```bash
pnpm install
# أو
npm install
```

### 3. تشغيل سيرفر التطوير
```bash
pnpm dev
# أو
npm run dev
```

افتح المتصفح على:
👉 **`http://localhost:3000`**
