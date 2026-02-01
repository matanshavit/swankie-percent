'use client'

import { useState, useCallback } from 'react'
import { MovieSearch } from '@/components/MovieSearch'
import { PathDisplay } from '@/components/PathDisplay'
import { ProgressDisplay } from '@/components/ProgressDisplay'
import { DarkModeToggle } from '@/components/DarkModeToggle'
import { AdvancedSettings, CullingOptions } from '@/components/AdvancedSettings'
import { RateLimitIndicator } from '@/components/RateLimitIndicator'
import { ApiKeyInput } from '@/components/ApiKeyInput'
import { Movie, SolveProgress, SolveResult } from '@/types'
import { useApiKey } from '@/hooks/useApiKey'

export default function Home() {
  const { apiKey } = useApiKey()
  const [startMovie, setStartMovie] = useState<Movie | null>(null)
  const [endMovie, setEndMovie] = useState<Movie | null>(null)
  const [mode, setMode] = useState<'direct' | 'swankie'>('swankie')
  const [findAll, setFindAll] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [progress, setProgress] = useState<SolveProgress | null>(null)
  const [result, setResult] = useState<SolveResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [cullingOptions, setCullingOptions] = useState<CullingOptions>({
    castLimit: 20,
    moviePercent: 50,
    movieFloor: 15,
  })

  const handleSolve = useCallback(async () => {
    if (!startMovie || !endMovie) return

    setIsSearching(true)
    setProgress(null)
    setResult(null)
    setError(null)

    const url = `/api/solve?start=${startMovie.id}&end=${endMovie.id}&mode=${mode}&all=${findAll}&castLimit=${cullingOptions.castLimit}&moviePercent=${cullingOptions.moviePercent}&movieFloor=${cullingOptions.movieFloor}${apiKey ? `&apiKey=${encodeURIComponent(apiKey)}` : ''}`
    const eventSource = new EventSource(url)

    eventSource.addEventListener('progress', (e) => {
      setProgress(JSON.parse(e.data))
    })

    eventSource.addEventListener('result', (e) => {
      setResult(JSON.parse(e.data))
    })

    eventSource.addEventListener('error', (e: Event) => {
      const messageEvent = e as MessageEvent
      if (messageEvent.data) {
        setError(JSON.parse(messageEvent.data).error)
      }
    })

    eventSource.addEventListener('done', () => {
      setIsSearching(false)
      eventSource.close()
      // Trigger re-fetch of rate limit
      window.dispatchEvent(new Event('solve-complete'))
    })

    eventSource.onerror = () => {
      setIsSearching(false)
      setError('Connection error')
      eventSource.close()
    }
  }, [startMovie, endMovie, mode, findAll, cullingOptions, apiKey])

  return (
    <main className="min-h-screen bg-gray-100 dark:bg-gray-900 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between mb-2">
          <div className="w-24" /> {/* Spacer for centering */}
          <h1 className="text-3xl font-bold text-center text-gray-900 dark:text-gray-100">Swankie % Solver</h1>
          <div className="flex items-center gap-3">
            <RateLimitIndicator />
            <DarkModeToggle />
          </div>
        </div>
        <p className="text-center text-gray-600 dark:text-gray-400 mb-8">
          Find the shortest path with Swankie between two movies
        </p>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <MovieSearch label="Start Movie" value={startMovie} onChange={setStartMovie} />
            <MovieSearch label="End Movie" value={endMovie} onChange={setEndMovie} />
          </div>

          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Mode:</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'direct' | 'swankie')}
                className="border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 rounded-lg px-3 py-1.5"
              >
                <option value="swankie">Swankie %</option>
                <option value="direct">Direct Path</option>
              </select>
            </div>

            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={findAll}
                onChange={(e) => setFindAll(e.target.checked)}
                className="rounded border-gray-300 dark:border-gray-600"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">Find all tied paths</span>
            </label>

            <button
              onClick={handleSolve}
              disabled={!startMovie || !endMovie || isSearching}
              className="ml-auto px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSearching ? 'Searching...' : 'Find Path'}
            </button>
          </div>

          <div className="space-y-4 mb-6">
            <AdvancedSettings value={cullingOptions} onChange={setCullingOptions} />
            <ApiKeyInput />
          </div>

          <ProgressDisplay progress={progress} isSearching={isSearching} />

          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4 text-red-700 dark:text-red-400">
              {error}
            </div>
          )}
        </div>

        {result && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                {result.paths ? `${result.paths.length} Path${result.paths.length > 1 ? 's' : ''} Found` : 'Path Found'}
              </h2>
              <span className="text-gray-600 dark:text-gray-400">{result.degrees} degree{result.degrees !== 1 ? 's' : ''}</span>
            </div>

            {result.paths ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {result.paths.map((path, i) => (
                  <PathDisplay key={i} path={path} index={i} />
                ))}
              </div>
            ) : result.path ? (
              <PathDisplay path={result.path} />
            ) : null}
          </div>
        )}
      </div>
    </main>
  )
}
