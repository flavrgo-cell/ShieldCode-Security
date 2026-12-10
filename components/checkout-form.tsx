'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useI18n } from '@/lib/i18n'

interface CheckoutFormProps { merchantName?: string; defaultAmount?: number }

// Keep legacy callers compatible without accepting arbitrary prices, card data, or selfie uploads.
export function CheckoutForm(_props: CheckoutFormProps) {
  const { locale, dir } = useI18n()
  const ar = locale === 'ar'
  return <section dir={dir} className="space-y-3 rounded-xl border p-4">
    <h2 className="font-semibold">{ar ? 'التحقق من المعاملة' : 'Checkout verification'}</h2>
    <p className="text-sm text-muted-foreground">{ar
      ? 'انتقل إلى المتجر لاختيار منتج وبطاقة محصّنة بالوجه.'
      : 'Open the store to choose a product and an enrolled card.'}</p>
    <Button asChild><Link href="/store">{ar ? 'فتح المتجر' : 'Open store'}</Link></Button>
  </section>
}
