'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

interface ApiKeyContextType {
  apiKey: string | null
  setApiKey: (key: string | null) => void
  clearApiKey: () => void
}

const ApiKeyContext = createContext<ApiKeyContextType | null>(null)

export function ApiKeyProvider({ children }: { children: ReactNode }) {
  const [apiKey, setApiKeyState] = useState<string | null>(null)

  useEffect(() => {
    const stored = localStorage.getItem('tmdb_api_key')
    if (stored) setApiKeyState(stored)
  }, [])

  const setApiKey = (key: string | null) => {
    if (key) {
      localStorage.setItem('tmdb_api_key', key)
    } else {
      localStorage.removeItem('tmdb_api_key')
    }
    setApiKeyState(key)
  }

  const clearApiKey = () => setApiKey(null)

  return (
    <ApiKeyContext.Provider value={{ apiKey, setApiKey, clearApiKey }}>
      {children}
    </ApiKeyContext.Provider>
  )
}

export function useApiKey() {
  const context = useContext(ApiKeyContext)
  if (!context) throw new Error('useApiKey must be used within ApiKeyProvider')
  return context
}
