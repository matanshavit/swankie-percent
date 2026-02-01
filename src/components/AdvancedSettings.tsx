'use client'

import { useState } from 'react'

export interface CullingOptions {
  castLimit: number
  moviePercent: number
  movieFloor: number
}

interface AdvancedSettingsProps {
  value: CullingOptions
  onChange: (options: CullingOptions) => void
}

export function AdvancedSettings({ value, onChange }: AdvancedSettingsProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 flex items-center justify-between text-left bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
      >
        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
          Advanced Settings
        </span>
        <svg
          className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="px-4 py-4 space-y-4 bg-white dark:bg-gray-800">
          {/* Cast Limit */}
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Cast Limit
              </label>
              <span className="text-sm text-gray-500 dark:text-gray-400">{value.castLimit}</span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              value={value.castLimit}
              onChange={(e) => onChange({ ...value, castLimit: parseInt(e.target.value) })}
              className="w-full accent-blue-600"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Max actors to consider per movie
            </p>
          </div>

          {/* Movie Percent */}
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Movie Percent
              </label>
              <span className="text-sm text-gray-500 dark:text-gray-400">{value.moviePercent}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={value.moviePercent}
              onChange={(e) => onChange({ ...value, moviePercent: parseInt(e.target.value) })}
              className="w-full accent-blue-600"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Top % of actor&apos;s movies by popularity
            </p>
          </div>

          {/* Movie Floor */}
          <div>
            <div className="flex justify-between mb-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Movie Floor
              </label>
              <span className="text-sm text-gray-500 dark:text-gray-400">{value.movieFloor}</span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              value={value.movieFloor}
              onChange={(e) => onChange({ ...value, movieFloor: parseInt(e.target.value) })}
              className="w-full accent-blue-600"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Minimum movies to consider regardless of percent
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
