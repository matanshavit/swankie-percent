'use client'

import { ReactNode } from 'react'
import { ApiKeyProvider } from '@/hooks/useApiKey'

export function Providers({ children }: { children: ReactNode }) {
  return <ApiKeyProvider>{children}</ApiKeyProvider>
}
