'use client'

import { useState, useEffect } from 'react'
import { useApiKey } from '@/hooks/useApiKey'

interface RateLimitInfo {
  remaining: number
  resetAt: number
  unlimited?: boolean
}

export function RateLimitIndicator() {
  const { apiKey } = useApiKey()
  const [info, setInfo] = useState<RateLimitInfo | null>(null)
  const [showTooltip, setShowTooltip] = useState(false)

  useEffect(() => {
    if (apiKey) {
      setInfo({ remaining: Infinity, unlimited: true, resetAt: 0 })
      return
    }

    async function fetchLimit() {
      const res = await fetch('/api/rate-limit')
      const data = await res.json()
      setInfo(data)
    }
    fetchLimit()

    const handleSolveComplete = () => {
      if (!apiKey) fetchLimit()
    }
    window.addEventListener('solve-complete', handleSolveComplete)
    return () => window.removeEventListener('solve-complete', handleSolveComplete)
  }, [apiKey])

  if (!info) return null

  const isUnlimited = info.unlimited || apiKey

  // Dev mode indicator
  if (info.unlimited && !apiKey) {
    return (
      <div className="text-sm text-green-500 dark:text-green-400 flex items-center gap-1">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
        </svg>
        <span>Dev Mode</span>
      </div>
    )
  }

  return (
    <div
      className="relative inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 cursor-help"
      onMouseEnter={() => setShowTooltip(true)}
      onMouseLeave={() => setShowTooltip(false)}
    >
      {isUnlimited ? (
        <>
          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <span>Unlimited</span>
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <span>{info.remaining}/10 solves</span>
        </>
      )}

      {showTooltip && (
        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-64 p-3 bg-gray-900 dark:bg-gray-700 text-white text-xs rounded-lg shadow-lg z-50">
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 border-4 border-transparent border-b-gray-900 dark:border-b-gray-700" />
          {isUnlimited ? (
            <p>Using your own TMDB API key. Unlimited solves!</p>
          ) : (
            <>
              <p className="mb-2">
                Free tier: 10 solves per hour to protect our API quota.
              </p>
              <p>
                Want unlimited? Add your own free{' '}
                <a
                  href="https://www.themoviedb.org/settings/api"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-blue-300 hover:text-blue-200"
                >
                  TMDB API key
                </a>
                {' '}in settings below.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
