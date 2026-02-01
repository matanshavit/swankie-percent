export interface Movie {
  id: number
  title: string
  year: number | null
}

export interface PathNode {
  nodeId: string
  id: number
  name: string
  isMovie: boolean
  year?: number
}

export interface SolveProgress {
  phase: string
  nodesExplored: number
  queueSize: number
}

export interface SolveResult {
  path?: PathNode[]
  paths?: PathNode[][]
  degrees: number
}
