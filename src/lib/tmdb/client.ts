import { Movie, Person, TMDBSearchResponse, TMDBCreditsResponse, TMDBMovieCreditsResponse, TMDBMovieResult } from './types'
import { RateLimiter } from './rate-limiter'

const TMDB_BASE_URL = 'https://api.themoviedb.org/3'

export class TMDBClient {
  private apiKey: string
  private rateLimiter = new RateLimiter()

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.TMDB_API_KEY || ''
    if (!this.apiKey) {
      throw new Error('TMDB_API_KEY not set')
    }
  }

  private async fetch<T>(endpoint: string, params: Record<string, string> = {}): Promise<T> {
    await this.rateLimiter.acquire()

    const url = new URL(`${TMDB_BASE_URL}${endpoint}`)
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    })

    if (!response.ok) {
      throw new Error(`TMDB API error: ${response.status}`)
    }

    return response.json() as Promise<T>
  }

  async searchMovie(query: string): Promise<Movie[]> {
    const data = await this.fetch<TMDBSearchResponse>('/search/movie', { query })
    return data.results.slice(0, 10).map((m) => ({
      id: m.id,
      title: m.title,
      year: m.release_date ? parseInt(m.release_date.slice(0, 4)) : null,
    }))
  }

  async getMovie(movieId: number): Promise<Movie> {
    const data = await this.fetch<TMDBMovieResult>(`/movie/${movieId}`)
    return {
      id: data.id,
      title: data.title,
      year: data.release_date ? parseInt(data.release_date.slice(0, 4)) : null,
    }
  }

  async getMovieCredits(movieId: number, limit?: number): Promise<Person[]> {
    const data = await this.fetch<TMDBCreditsResponse>(`/movie/${movieId}/credits`)
    let cast = data.cast
    if (limit !== undefined) {
      cast = cast.slice(0, limit)
    }
    return cast.map((c) => ({ id: c.id, name: c.name }))
  }

  async getPersonMovies(
    personId: number,
    options: { limit?: number; percent?: number; floor?: number } = {}
  ): Promise<Movie[]> {
    const data = await this.fetch<TMDBMovieCreditsResponse>(`/person/${personId}/movie_credits`)

    const movies = data.cast
      .filter((m) => m.release_date) // Filter unreleased
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0)) // Sort by popularity

    const total = movies.length
    if (total === 0) return []

    let take = total
    if (options.percent !== undefined) {
      take = Math.max(1, Math.floor(total * options.percent))
      if (options.floor !== undefined) {
        take = Math.max(take, Math.min(options.floor, total))
      }
    }
    if (options.limit !== undefined) {
      take = Math.min(take, options.limit)
    }

    return movies.slice(0, take).map((m) => ({
      id: m.id,
      title: m.title,
      year: m.release_date ? parseInt(m.release_date.slice(0, 4)) : null,
    }))
  }

  async getPerson(personId: number): Promise<Person> {
    const data = await this.fetch<{ id: number; name: string }>(`/person/${personId}`)
    return { id: data.id, name: data.name }
  }
}
