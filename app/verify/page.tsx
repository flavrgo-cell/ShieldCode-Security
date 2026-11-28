import { Suspense } from 'react'
import { Spinner } from '@/components/ui/spinner'
import { VerifyContent } from './verify-content'

export default function VerifyPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <Spinner className="size-8 text-primary" />
      </div>
    }>
      <VerifyContent />
    </Suspense>
  )
}
