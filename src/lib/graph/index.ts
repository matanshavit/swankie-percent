import { Movie, Person } from '../tmdb'

export interface NodeInfo {
  id: number
  name: string
  isMovie: boolean
  year?: number
}

export interface GraphOptions {
  castLimit?: number
  movieLimit?: number
  moviePercent?: number
  movieFloor?: number
}

// Interface for TMDB client methods used by MovieGraph
export interface TMDBClientInterface {
  getMovieCredits(movieId: number, limit?: number): Promise<Person[]>
  getPersonMovies(personId: number, options: { limit?: number; percent?: number; floor?: number }): Promise<Movie[]>
  getMovie(movieId: number): Promise<Movie>
  getPerson(personId: number): Promise<Person>
}

export class MovieGraph {
  private client: TMDBClientInterface
  private options: GraphOptions

  // Adjacency list: nodeId -> Set of neighbor nodeIds
  edges: Map<string, Set<string>> = new Map()
  // Node metadata cache
  nodes: Map<string, NodeInfo> = new Map()
  // Track explored nodes (neighbors fetched)
  explored: Set<string> = new Set()

  constructor(client: TMDBClientInterface, options: GraphOptions = {}) {
    this.client = client
    this.options = options
  }

  static movieId(tmdbId: number): string {
    return `m${tmdbId}`
  }

  static personId(tmdbId: number): string {
    return `p${tmdbId}`
  }

  addMovie(movie: Movie): string {
    const nodeId = MovieGraph.movieId(movie.id)
    if (!this.nodes.has(nodeId)) {
      this.nodes.set(nodeId, {
        id: movie.id,
        name: movie.title,
        isMovie: true,
        year: movie.year ?? undefined,
      })
      this.edges.set(nodeId, new Set())
    }
    return nodeId
  }

  addPerson(person: Person): string {
    const nodeId = MovieGraph.personId(person.id)
    if (!this.nodes.has(nodeId)) {
      this.nodes.set(nodeId, {
        id: person.id,
        name: person.name,
        isMovie: false,
      })
      this.edges.set(nodeId, new Set())
    }
    return nodeId
  }

  addEdge(node1: string, node2: string): void {
    if (!this.edges.has(node1)) this.edges.set(node1, new Set())
    if (!this.edges.has(node2)) this.edges.set(node2, new Set())
    this.edges.get(node1)!.add(node2)
    this.edges.get(node2)!.add(node1)
  }

  async exploreNode(nodeId: string): Promise<Set<string>> {
    if (this.explored.has(nodeId)) {
      return this.edges.get(nodeId) || new Set()
    }

    const node = this.nodes.get(nodeId)
    if (!node) return new Set()

    if (node.isMovie) {
      const cast = await this.client.getMovieCredits(node.id, this.options.castLimit)
      for (const person of cast) {
        const personNode = this.addPerson(person)
        this.addEdge(nodeId, personNode)
      }
    } else {
      const movies = await this.client.getPersonMovies(node.id, {
        limit: this.options.movieLimit,
        percent: this.options.moviePercent,
        floor: this.options.movieFloor,
      })
      for (const movie of movies) {
        const movieNode = this.addMovie(movie)
        this.addEdge(nodeId, movieNode)
      }
    }

    this.explored.add(nodeId)
    return this.edges.get(nodeId) || new Set()
  }

  getNeighbors(nodeId: string): Set<string> {
    return this.edges.get(nodeId) || new Set()
  }

  getNodeInfo(nodeId: string): NodeInfo | undefined {
    return this.nodes.get(nodeId)
  }
}
