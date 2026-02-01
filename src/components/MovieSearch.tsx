'use client'

import { useState, useEffect, useRef } from 'react'
import { Movie } from '@/types'

interface MovieSearchProps {
  label: string
  value: Movie | null
  onChange: (movie: Movie | null) => void
}

export function MovieSearch({ label, value, onChange }: MovieSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Movie[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const debounceRef = useRef<NodeJS.Timeout>(undefined)

  useEffect(() => {
    if (query.length < 2) {
      setResults([])
      return
    }

    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setIsLoading(true)
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        setResults(data.movies || [])
        setIsOpen(true)
      } catch (e) {
        console.error(e)
      } finally {
        setIsLoading(false)
      }
    }, 300)

    return () => clearTimeout(debounceRef.current)
  }, [query])

  const handleSelect = (movie: Movie) => {
    onChange(movie)
    setQuery(`${movie.title} (${movie.year || 'N/A'})`)
    setIsOpen(false)
  }

  return (
    <div className="relative">
      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
      <input
        type="text"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          if (value) onChange(null)
        }}
        placeholder="Search for a movie..."
        className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200 dark:placeholder-gray-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      />
      {isLoading && (
        <div className="absolute right-3 top-9">
          <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full" />
        </div>
      )}
      {isOpen && results.length > 0 && (
        <ul className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg max-h-60 overflow-auto">
          {results.map((movie) => (
            <li
              key={movie.id}
              onClick={() => handleSelect(movie)}
              className="px-4 py-2 hover:bg-blue-50 dark:hover:bg-gray-700 cursor-pointer"
            >
              <span className="font-medium text-gray-900 dark:text-gray-100">{movie.title}</span>
              {movie.year && <span className="text-gray-500 dark:text-gray-400 ml-2">({movie.year})</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
