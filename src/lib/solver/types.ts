export interface PathResult {
  path: string[]
  degrees: number
}

export interface MultiPathResult {
  paths: string[][]
  degrees: number
}

export interface SolverProgress {
  phase: string
  nodesExplored: number
  queueSize: number
  currentDepth: number
}

export type ProgressCallback = (progress: SolverProgress) => void
