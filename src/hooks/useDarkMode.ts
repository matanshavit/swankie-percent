'use client'

import { useRef, useReducer, useEffect, useCallback } from 'react'

type State = { isDark: boolean | null; mounted: boolean }
type Action = { type: 'mount'; isDark: boolean } | { type: 'toggle' } | { type: 'system'; isDark: boolean }

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'mount':
      return { isDark: action.isDark, mounted: true }
    case 'toggle':
      return { ...state, isDark: !state.isDark }
    case 'system':
      return { ...state, isDark: action.isDark }
    default:
      return state
  }
}

export function useDarkMode() {
  const [state, dispatch] = useReducer(reducer, { isDark: null, mounted: false })
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true

    const stored = localStorage.getItem('darkMode')
    const isDark = stored !== null
      ? stored === 'true'
      : window.matchMedia('(prefers-color-scheme: dark)').matches

    dispatch({ type: 'mount', isDark })
  }, [])

  useEffect(() => {
    if (!state.mounted) return
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e: MediaQueryListEvent) => {
      if (localStorage.getItem('darkMode') === null) {
        dispatch({ type: 'system', isDark: e.matches })
      }
    }
    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [state.mounted])

  useEffect(() => {
    if (state.isDark === null) return
    document.documentElement.classList.toggle('dark', state.isDark)
  }, [state.isDark])

  const toggle = useCallback(() => {
    const newValue = !state.isDark
    localStorage.setItem('darkMode', String(newValue))
    dispatch({ type: 'toggle' })
  }, [state.isDark])

  return { isDark: state.mounted ? state.isDark : null, toggle }
}
