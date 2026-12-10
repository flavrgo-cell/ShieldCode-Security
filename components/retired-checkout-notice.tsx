'use client'

import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LanguageSwitcher } from '@/components/language-switcher'
import { useI18n } from '@/lib/i18n'

export function RetiredCheckoutNotice() {
  const { locale, dir } = useI18n()
  const ar = locale === 'ar'
  return <main dir={dir} className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-5 p-4">
    <div className="flex justify-end"><LanguageSwitcher /></div>
    <section className="glass-panel space-y-4 rounded-2xl p-6 sm:p-8">
      <ShieldCheck className="size-8 text-primary" aria-hidden="true" />
      <h1 className="text-2xl font-extrabold">{ar ? 'توقّف مسار الموافقة القديم' : 'Legacy checkout retired'}</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">{ar
        ? 'لم تعد روابط الموافقة القديمة صالحة. إذا كنت أنت من بدأ المعاملة، افتح المتجر وابدأ التحقق بالوجه من هناك.'
        : 'Older approval links no longer work. If you started the checkout, open the store and begin the face check there.'}</p>
      <Button asChild><Link href="/store">{ar ? 'فتح المتجر' : 'Open store'}</Link></Button>
    </section>
  </main>
}
