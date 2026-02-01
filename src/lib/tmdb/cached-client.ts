import { unstable_cache } from 'next/cache'
import { TMDBClient } from './client'
import { Movie, Person } from './types'

const CACHE_REVALIDATE = 86400 // 24 hours

// Create cached versions of expensive TMDB calls
export function createCachedClient(apiKey?: string) {
  const client = new TMDBClient(apiKey)

  const getCachedMovieCredits = unstable_cache(
    async (movieId: number, limit?: number): Promise<Person[]> => {
      return client.getMovieCredits(movieId, limit)
    },
    ['tmdb-movie-credits'],
    { revalidate: CACHE_REVALIDATE, tags: ['tmdb'] }
  )

  const getCachedPersonMovies = unstable_cache(
    async (
      personId: number,
      options: { limit?: number; percent?: number; floor?: number }
    ): Promise<Movie[]> => {
      return client.getPersonMovies(personId, options)
    },
    ['tmdb-person-movies'],
    { revalidate: CACHE_REVALIDATE, tags: ['tmdb'] }
  )

  const getCachedMovie = unstable_cache(
    async (movieId: number): Promise<Movie> => {
      return client.getMovie(movieId)
    },
    ['tmdb-movie'],
    { revalidate: CACHE_REVALIDATE, tags: ['tmdb'] }
  )

  const getCachedPerson = unstable_cache(
    async (personId: number): Promise<Person> => {
      return client.getPerson(personId)
    },
    ['tmdb-person'],
    { revalidate: CACHE_REVALIDATE, tags: ['tmdb'] }
  )

  return {
    // Cached methods
    getMovieCredits: getCachedMovieCredits,
    getPersonMovies: getCachedPersonMovies,
    getMovie: getCachedMovie,
    getPerson: getCachedPerson,
    // Non-cached (search results change frequently)
    searchMovie: client.searchMovie.bind(client),
  }
}

export type CachedTMDBClient = ReturnType<typeof createCachedClient>
