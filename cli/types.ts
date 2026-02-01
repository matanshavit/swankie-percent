export interface GlobalOptions {
  direct: boolean
  allPaths: boolean
  headless: boolean
  keepOpen: boolean
  castLimit: string
  moviePercent: string
  movieFloor: string
}

export interface Challenge {
  startId: number
  endId: number
  startTitle?: string
  endTitle?: string
}
