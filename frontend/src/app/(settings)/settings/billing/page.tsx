import { Suspense } from 'react'
import BillingPage from '@/app/(dashboard)/billing/page'

export default function SettingsBillingPage() {
  return (
    <div className="w-full max-w-250 mx-auto">
      <Suspense>
        <BillingPage />
      </Suspense>
    </div>
  )
}
