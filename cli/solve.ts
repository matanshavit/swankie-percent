import { TMDBClient } from '../src/lib/tmdb/client'
import { MovieGraph } from '../src/lib/graph'
import { SwankieSolver, NOMADLAND_ID } from '../src/lib/solver'
import type { GlobalOptions, Challenge } from './types'
import { ProgressDisplay } from './ui/progress'
import { pickPath } from './ui/path-picker'
import { displayPath } from './ui/path-display'

export interface SolveResult {
  path: string[]
  graph: MovieGraph
  degrees: number
}

export async function solve(
  challenge: Challenge,
  options: GlobalOptions
): Promise<SolveResult | null> {
  const apiKey = process.env.TMDB_API_KEY
  if (!apiKey) {
    console.error('Error: TMDB_API_KEY not set in environment')
    process.exit(1)
  }

  const client = new TMDBClient(apiKey)
  const graph = new MovieGraph(client, {
    castLimit: parseInt(options.castLimit),
    moviePercent: parseInt(options.moviePercent) / 100,
    movieFloor: parseInt(options.movieFloor),
  })

  // Fetch and add start/end movies and Nomadland to graph
  // Nomadland must be in the graph for Swankie mode's bidirectional BFS
  console.log('Fetching movie info...')
  const [startMovie, endMovie, nomadlandMovie] = await Promise.all([
    client.getMovie(challenge.startId),
    client.getMovie(challenge.endId),
    client.getMovie(NOMADLAND_ID),
  ])

  graph.addMovie(startMovie)
  graph.addMovie(endMovie)
  graph.addMovie(nomadlandMovie)

  console.log(`\nStart: ${startMovie.title} (${startMovie.year})`)
  console.log(`End: ${endMovie.title} (${endMovie.year})`)
  console.log('')

  const progress = new ProgressDisplay()
  const solver = new SwankieSolver(graph, {
    noRepeatActors: true,
    onProgress: (p) => progress.update(p),
  })

  let path: string[]
  let degrees: number

  if (options.allPaths) {
    // Find all paths at optimal distance
    console.log('Finding all optimal paths...')
    const result = options.direct
      ? await solver.solveDirectAll(challenge.startId, challenge.endId)
      : null // Swankie mode doesn't have solveAll yet, fall back to single

    if (!result && !options.direct) {
      // Fall back to single path for Swankie mode
      const singleResult = await solver.solve(challenge.startId, challenge.endId)
      if (!singleResult) {
        progress.complete()
        console.log('No path found!')
        return null
      }
      path = singleResult.path
      degrees = singleResult.degrees
    } else if (result) {
      progress.complete()
      console.log(`Found ${result.paths.length} path(s) with ${result.degrees} degrees`)
      path = await pickPath(result.paths, graph)
      degrees = result.degrees
    } else {
      progress.complete()
      console.log('No path found!')
      return null
    }
  } else {
    // Find single optimal path
    console.log(options.direct ? 'Finding direct path...' : 'Finding Swankie path...')
    const result = options.direct
      ? await solver.solveDirect(challenge.startId, challenge.endId)
      : await solver.solve(challenge.startId, challenge.endId)

    progress.complete()

    if (!result) {
      console.log('No path found!')
      return null
    }

    path = result.path
    degrees = result.degrees
  }

  displayPath(path, graph)

  return { path, graph, degrees }
}
