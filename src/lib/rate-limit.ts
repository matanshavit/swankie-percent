import type { Context } from 'hono'
import { getCookie, setCookie } from 'hono/cookie'

const LIMIT = 10
const WINDOW_MS = 60 * 60 * 1000 // 1 hour
const COOKIE_NAME = 'swankie_rate_limit'

interface RateLimitData {
  count: number
  windowStart: number
}

function parseRateLimitData(cookieValue: string | undefined): RateLimitData {
  const now = Date.now()
  let data: RateLimitData = { count: 0, windowStart: now }

  if (cookieValue) {
    try {
      data = JSON.parse(cookieValue)
      // Reset if window expired
      if (now - data.windowStart > WINDOW_MS) {
        data = { count: 0, windowStart: now }
      }
    } catch {
      data = { count: 0, windowStart: now }
    }
  }

  return data
}

export function checkRateLimit(c: Context): {
  allowed: boolean
  remaining: number
  resetAt: number
} {
  const cookieValue = getCookie(c, COOKIE_NAME)
  const data = parseRateLimitData(cookieValue)

  const resetAt = data.windowStart + WINDOW_MS
  const remaining = Math.max(0, LIMIT - data.count)

  return {
    allowed: data.count < LIMIT,
    remaining,
    resetAt,
  }
}

export function incrementRateLimit(c: Context): void {
  const cookieValue = getCookie(c, COOKIE_NAME)
  const data = parseRateLimitData(cookieValue)

  data.count++

  setCookie(c, COOKIE_NAME, JSON.stringify(data), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'Lax',
    maxAge: WINDOW_MS / 1000,
  })
}

export function isUnlimitedMode(): boolean {
  return process.env.UNLIMITED_MODE === 'true'
}
