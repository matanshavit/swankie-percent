import { Hono } from 'hono'
import { handle } from 'hono/vercel'
import { streamSSE } from 'hono/streaming'
import { createCachedClient } from '@/lib/tmdb/cached-client'
import { MovieGraph } from '@/lib/graph'
import { SwankieSolver, NOMADLAND_ID } from '@/lib/solver'
import { checkRateLimit, incrementRateLimit, isUnlimitedMode } from '@/lib/rate-limit'

export const runtime = 'nodejs'
export const maxDuration = 60 // Allow longer execution for BFS

const app = new Hono().basePath('/api')

app.get('/health', (c) => c.json({ status: 'ok' }))

// Rate limit check endpoint
app.get('/rate-limit', (c) => {
  if (isUnlimitedMode()) {
    return c.json({ unlimited: true, remaining: Infinity })
  }

  const { remaining, resetAt } = checkRateLimit(c)
  return c.json({ remaining, resetAt, limit: 10 })
})

// Movie search endpoint
app.get('/search', async (c) => {
  const query = c.req.query('q')
  if (!query) {
    return c.json({ error: 'Missing query parameter' }, 400)
  }

  const userApiKey = c.req.header('X-TMDB-API-Key')
  const client = createCachedClient(userApiKey || undefined)
  const movies = await client.searchMovie(query)
  return c.json({ movies })
})

// Solve endpoint with SSE streaming
app.get('/solve', async (c) => {
  const startId = parseInt(c.req.query('start') || '')
  const endId = parseInt(c.req.query('end') || '')
  const mode = c.req.query('mode') || 'direct' // 'direct' | 'swankie'
  const findAll = c.req.query('all') === 'true'

  // Parse culling options from query params
  const castLimitParam = parseInt(c.req.query('castLimit') || '20')
  const moviePercentParam = parseInt(c.req.query('moviePercent') || '50') / 100
  const movieFloorParam = parseInt(c.req.query('movieFloor') || '15')

  if (isNaN(startId) || isNaN(endId)) {
    return c.json({ error: 'Invalid movie IDs' }, 400)
  }

  // Check for user-provided API key (header or query param for SSE)
  const userApiKey = c.req.header('X-TMDB-API-Key') || c.req.query('apiKey')
  const usingOwnKey = !!userApiKey

  // Check rate limit before processing (skip if using own key)
  if (!usingOwnKey && !isUnlimitedMode()) {
    const { allowed } = checkRateLimit(c)
    if (!allowed) {
      return c.json({
        error: 'Rate limit exceeded. Try again later or use your own TMDB API key.',
        remaining: 0
      }, 429)
    }
    // Increment rate limit BEFORE streaming (so cookie can be set in headers)
    incrementRateLimit(c)
  }

  return streamSSE(c, async (stream) => {
    const client = createCachedClient(userApiKey || undefined)
    const graph = new MovieGraph(client, {
      castLimit: isNaN(castLimitParam) ? 20 : Math.max(1, Math.min(50, castLimitParam)),
      moviePercent: isNaN(moviePercentParam) ? 0.5 : Math.max(0.1, Math.min(1, moviePercentParam)),
      movieFloor: isNaN(movieFloorParam) ? 15 : Math.max(1, Math.min(50, movieFloorParam)),
    })

    // Add start and end movies
    const startMovie = await client.getMovie(startId)
    const endMovie = await client.getMovie(endId)
    graph.addMovie(startMovie)
    graph.addMovie(endMovie)

    // Add Nomadland for swankie mode
    if (mode === 'swankie') {
      const nomadland = await client.getMovie(NOMADLAND_ID)
      graph.addMovie(nomadland)
    }

    const solver = new SwankieSolver(graph, {
      noRepeatActors: true,
      onProgress: async (progress) => {
        await stream.writeSSE({
          event: 'progress',
          data: JSON.stringify(progress),
        })
      },
    })

    // Send initial info
    await stream.writeSSE({
      event: 'start',
      data: JSON.stringify({
        startMovie: { id: startMovie.id, title: startMovie.title, year: startMovie.year },
        endMovie: { id: endMovie.id, title: endMovie.title, year: endMovie.year },
        mode,
        findAll,
      }),
    })

    try {
      let result
      if (findAll) {
        result = mode === 'swankie'
          ? await solver.solve(startId, endId) // TODO: implement solveAll for swankie
          : await solver.solveDirectAll(startId, endId)
      } else {
        result = mode === 'swankie'
          ? await solver.solve(startId, endId)
          : await solver.solveDirect(startId, endId)
      }

      if (result) {
        // Enrich paths with node info
        const enrichPath = (path: string[]) => path.map((nodeId) => {
          const info = graph.getNodeInfo(nodeId)
          return info ? { nodeId, ...info } : { nodeId, name: nodeId, isMovie: nodeId.startsWith('m') }
        })

        const enrichedResult = 'paths' in result
          ? { ...result, paths: result.paths.map(enrichPath) }
          : { ...result, path: enrichPath(result.path) }

        await stream.writeSSE({
          event: 'result',
          data: JSON.stringify(enrichedResult),
        })
      } else {
        await stream.writeSSE({
          event: 'error',
          data: JSON.stringify({ error: 'No path found' }),
        })
      }
    } catch (error) {
      await stream.writeSSE({
        event: 'error',
        data: JSON.stringify({ error: String(error) }),
      })
    }

    await stream.writeSSE({ event: 'done', data: '{}' })
  })
})

export const GET = handle(app)
export const POST = handle(app)
