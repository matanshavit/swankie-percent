import { MovieGraph } from '../graph'
import { PathResult, MultiPathResult, SolverProgress, ProgressCallback } from './types'

// Verified TMDB IDs
export const NOMADLAND_ID = 581734
export const SWANKIE_ID = 2776341

const PROGRESS_INTERVAL = 1000 // ms

export class SwankieSolver {
  private graph: MovieGraph
  private noRepeatActors: boolean
  private onProgress?: ProgressCallback
  private nomadlandNode: string
  private swankieNode: string
  private lastProgressTime = 0
  private stats: SolverProgress = {
    phase: '',
    nodesExplored: 0,
    queueSize: 0,
    currentDepth: 0,
  }

  constructor(
    graph: MovieGraph,
    options: { noRepeatActors?: boolean; onProgress?: ProgressCallback } = {}
  ) {
    this.graph = graph
    this.noRepeatActors = options.noRepeatActors ?? true
    this.onProgress = options.onProgress
    this.nomadlandNode = MovieGraph.movieId(NOMADLAND_ID)
    this.swankieNode = MovieGraph.personId(SWANKIE_ID)
  }

  private emitProgress(): void {
    if (!this.onProgress) return
    const now = Date.now()
    if (now - this.lastProgressTime < PROGRESS_INTERVAL) return
    this.lastProgressTime = now
    this.onProgress({ ...this.stats })
  }

  async solveDirect(startMovieId: number, endMovieId: number): Promise<PathResult | null> {
    const startNode = MovieGraph.movieId(startMovieId)
    const endNode = MovieGraph.movieId(endMovieId)

    this.stats.phase = 'direct path'
    const path = await this.bidirectionalBfs(startNode, endNode)
    if (!path) return null

    return {
      path,
      degrees: this.countDegrees(path),
    }
  }

  async solveDirectAll(
    startMovieId: number,
    endMovieId: number,
    maxPaths = 50
  ): Promise<MultiPathResult | null> {
    const startNode = MovieGraph.movieId(startMovieId)
    const endNode = MovieGraph.movieId(endMovieId)

    this.stats.phase = 'bidirectional all-paths'
    const paths = await this.bidirectionalBfsAllPaths(startNode, endNode, maxPaths)
    if (paths.length === 0) return null

    return {
      paths,
      degrees: this.countDegrees(paths[0]),
    }
  }

  async solve(startMovieId: number, endMovieId: number): Promise<PathResult | null> {
    const startNode = MovieGraph.movieId(startMovieId)
    const endNode = MovieGraph.movieId(endMovieId)

    // Special cases
    if (startNode === this.nomadlandNode) {
      return this.solveFromNomadland(endNode)
    }
    if (endNode === this.nomadlandNode) {
      return this.solveToNomadland(startNode)
    }

    // Phase 1: start -> Nomadland
    this.stats.phase = 'start → Nomadland'
    const pathToNomadland = await this.bidirectionalBfs(startNode, this.nomadlandNode)
    if (!pathToNomadland) return null

    // Find entering actor
    let enteringActor: string | null = null
    for (let i = 0; i < pathToNomadland.length; i++) {
      if (pathToNomadland[i] === this.nomadlandNode && i > 0) {
        enteringActor = pathToNomadland[i - 1]
        break
      }
    }

    // Phase 2: Nomadland -> end
    this.stats.phase = 'Nomadland → end'
    const excluded = this.noRepeatActors && enteringActor ? new Set([enteringActor]) : new Set<string>()
    const pathFromNomadland = await this.bidirectionalBfs(this.nomadlandNode, endNode, excluded)
    if (!pathFromNomadland) return null

    // Combine paths
    const fullPath = [
      ...pathToNomadland,
      this.swankieNode,
      this.nomadlandNode,
      ...pathFromNomadland.slice(1),
    ]
    const dedupedPath = this.dedupePath(fullPath)

    return {
      path: dedupedPath,
      degrees: this.countDegrees(dedupedPath),
    }
  }

  private async bidirectionalBfs(
    start: string,
    target: string,
    excludedFromStart: Set<string> = new Set()
  ): Promise<string[] | null> {
    if (start === target) return [start]

    const queueFwd: string[] = [start]
    const visitedFwd: Map<string, string | null> = new Map([[start, null]])

    const queueBwd: string[] = [target]
    const visitedBwd: Map<string, string | null> = new Map([[target, null]])

    while (queueFwd.length > 0 && queueBwd.length > 0) {
      // Expand smaller frontier
      let meetingNode: string | null = null
      if (queueFwd.length <= queueBwd.length) {
        meetingNode = await this.expandFrontier(
          queueFwd,
          visitedFwd,
          visitedBwd,
          visitedFwd.size === 1 ? excludedFromStart : new Set()
        )
      } else {
        meetingNode = await this.expandFrontier(queueBwd, visitedBwd, visitedFwd, new Set())
      }

      if (meetingNode) {
        return this.reconstructBidirectionalPath(meetingNode, visitedFwd, visitedBwd)
      }

      this.stats.queueSize = queueFwd.length + queueBwd.length
      this.stats.nodesExplored = visitedFwd.size + visitedBwd.size
      this.emitProgress()
    }

    return null
  }

  private async expandFrontier(
    queue: string[],
    visited: Map<string, string | null>,
    otherVisited: Map<string, string | null>,
    excluded: Set<string>
  ): Promise<string | null> {
    const levelSize = queue.length
    for (let i = 0; i < levelSize; i++) {
      const current = queue.shift()
      if (!current) break

      this.stats.nodesExplored++
      const neighbors = await this.graph.exploreNode(current)

      for (const neighbor of neighbors) {
        if (visited.has(neighbor)) continue
        if (excluded.has(neighbor)) continue

        visited.set(neighbor, current)

        if (otherVisited.has(neighbor)) {
          return neighbor
        }

        queue.push(neighbor)
      }
    }

    return null
  }

  private reconstructBidirectionalPath(
    meetingNode: string,
    visitedFwd: Map<string, string | null>,
    visitedBwd: Map<string, string | null>
  ): string[] {
    // Build forward path
    const pathFwd: string[] = []
    let current: string | null = meetingNode
    while (current !== null) {
      pathFwd.push(current)
      current = visitedFwd.get(current) ?? null
    }
    pathFwd.reverse()

    // Build backward path
    const pathBwd: string[] = []
    current = visitedBwd.get(meetingNode) ?? null
    while (current !== null) {
      pathBwd.push(current)
      current = visitedBwd.get(current) ?? null
    }

    return [...pathFwd, ...pathBwd]
  }

  private async bidirectionalBfsAllPaths(
    start: string,
    target: string,
    maxPaths: number
  ): Promise<string[][]> {
    if (start === target) return [[start]]

    const distFwd: Map<string, number> = new Map([[start, 0]])
    const parentsFwd: Map<string, string[]> = new Map()
    const queueFwd: string[] = [start]

    const distBwd: Map<string, number> = new Map([[target, 0]])
    const parentsBwd: Map<string, string[]> = new Map()
    const queueBwd: string[] = [target]

    const meetingNodes: Set<string> = new Set()
    let bestDistance: number | null = null

    while (queueFwd.length > 0 || queueBwd.length > 0) {
      if (bestDistance !== null) {
        const fwdDepth = distFwd.get(queueFwd[0]) ?? 0
        const bwdDepth = distBwd.get(queueBwd[0]) ?? 0
        if (fwdDepth + bwdDepth > bestDistance) break
      }

      if (queueFwd.length > 0 && (queueBwd.length === 0 || queueFwd.length <= queueBwd.length)) {
        const newMeetings = await this.expandFrontierAll(queueFwd, distFwd, parentsFwd, distBwd)
        for (const node of newMeetings) {
          const totalDist = (distFwd.get(node) ?? 0) + (distBwd.get(node) ?? 0)
          if (bestDistance === null || totalDist <= bestDistance) {
            bestDistance = totalDist
            meetingNodes.add(node)
          }
        }
      } else if (queueBwd.length > 0) {
        const newMeetings = await this.expandFrontierAll(queueBwd, distBwd, parentsBwd, distFwd)
        for (const node of newMeetings) {
          const totalDist = (distFwd.get(node) ?? 0) + (distBwd.get(node) ?? 0)
          if (bestDistance === null || totalDist <= bestDistance) {
            bestDistance = totalDist
            meetingNodes.add(node)
          }
        }
      }

      this.stats.queueSize = queueFwd.length + queueBwd.length
      this.stats.nodesExplored = distFwd.size + distBwd.size
      this.emitProgress()
    }

    if (meetingNodes.size === 0) return []

    // Filter to only best distance meeting nodes
    const validMeetings = [...meetingNodes].filter((n) => {
      const d = (distFwd.get(n) ?? Infinity) + (distBwd.get(n) ?? Infinity)
      return d === bestDistance
    })

    // Reconstruct all paths
    const allPaths: string[][] = []
    for (const meeting of validMeetings) {
      if (allPaths.length >= maxPaths) break

      const fwdPaths = this.reconstructAllPathsLimited(parentsFwd, start, meeting, maxPaths - allPaths.length)
      const bwdPaths = this.reconstructAllPathsLimited(parentsBwd, target, meeting, maxPaths - allPaths.length)

      for (const fwdPath of fwdPaths) {
        if (allPaths.length >= maxPaths) break
        for (const bwdPath of bwdPaths) {
          if (allPaths.length >= maxPaths) break
          const bwdReversed = [...bwdPath].reverse()
          allPaths.push([...fwdPath, ...bwdReversed.slice(1)])
        }
      }
    }

    return allPaths
  }

  private async expandFrontierAll(
    queue: string[],
    distance: Map<string, number>,
    parents: Map<string, string[]>,
    otherDistance: Map<string, number>
  ): Promise<string[]> {
    if (queue.length === 0) return []

    const currentDepth = distance.get(queue[0]) ?? 0
    const levelSize = queue.length
    const meetingNodes: string[] = []

    for (let i = 0; i < levelSize; i++) {
      const current = queue.shift()
      if (!current) break
      if ((distance.get(current) ?? 0) !== currentDepth) {
        queue.unshift(current)
        break
      }

      const neighbors = await this.graph.exploreNode(current)
      for (const neighbor of neighbors) {
        const newDist = currentDepth + 1

        if (!distance.has(neighbor)) {
          distance.set(neighbor, newDist)
          parents.set(neighbor, [current])
          queue.push(neighbor)

          if (otherDistance.has(neighbor)) {
            meetingNodes.push(neighbor)
          }
        } else if (distance.get(neighbor) === newDist) {
          const p = parents.get(neighbor) || []
          p.push(current)
          parents.set(neighbor, p)
        }
      }
    }

    return meetingNodes
  }

  private reconstructAllPathsLimited(
    parents: Map<string, string[]>,
    start: string,
    target: string,
    maxPaths: number
  ): string[][] {
    const allPaths: string[][] = []
    this.reconstructPathsHelper(parents, start, target, [], allPaths, maxPaths)
    return allPaths
  }

  private reconstructPathsHelper(
    parents: Map<string, string[]>,
    start: string,
    current: string,
    currentPath: string[],
    allPaths: string[][],
    maxPaths: number
  ): void {
    if (allPaths.length >= maxPaths) return

    if (current === start) {
      allPaths.push([start, ...currentPath])
      return
    }

    for (const parent of parents.get(current) || []) {
      if (allPaths.length >= maxPaths) return
      this.reconstructPathsHelper(parents, start, parent, [current, ...currentPath], allPaths, maxPaths)
    }
  }

  private async solveFromNomadland(endNode: string): Promise<PathResult | null> {
    this.stats.phase = 'Nomadland → end'
    const path = await this.bidirectionalBfs(this.nomadlandNode, endNode)
    if (!path) return null

    const fullPath = [this.nomadlandNode, this.swankieNode, ...path]
    const deduped = this.dedupePath(fullPath)
    return { path: deduped, degrees: this.countDegrees(deduped) }
  }

  private async solveToNomadland(startNode: string): Promise<PathResult | null> {
    this.stats.phase = 'start → Nomadland'
    const path = await this.bidirectionalBfs(startNode, this.nomadlandNode)
    if (!path) return null

    const fullPath = [...path, this.swankieNode, this.nomadlandNode]
    const deduped = this.dedupePath(fullPath)
    return { path: deduped, degrees: this.countDegrees(deduped) }
  }

  private countDegrees(path: string[]): number {
    return path.filter((node) => node.startsWith('p')).length
  }

  private dedupePath(path: string[]): string[] {
    if (path.length === 0) return path
    const result = [path[0]]
    for (let i = 1; i < path.length; i++) {
      if (path[i] !== result[result.length - 1]) {
        result.push(path[i])
      }
    }
    return result
  }

  validatePath(path: string[]): boolean {
    return path.includes(this.swankieNode)
  }
}

export type { PathResult, MultiPathResult, SolverProgress } from './types'
