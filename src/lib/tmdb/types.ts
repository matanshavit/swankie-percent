export interface Movie {
  id: number
  title: string
  year: number | null
}

export interface Person {
  id: number
  name: string
}

export interface TMDBMovieResult {
  id: number
  title: string
  release_date?: string
  popularity?: number
}

export interface TMDBPersonResult {
  id: number
  name: string
  order?: number
}

export interface TMDBCreditsResponse {
  cast: TMDBPersonResult[]
}

export interface TMDBMovieCreditsResponse {
  cast: Array<TMDBMovieResult & { popularity?: number }>
}

export interface TMDBSearchResponse {
  results: TMDBMovieResult[]
}
