# Swankie Percent

A solver for [Movie to Movie](https://movietomovie.com/) - the "six degrees" game where you connect films through shared cast members. Inspired by [Northernlion's](https://www.youtube.com/@Northernlion) "Swankie%" strategy.

## What is Swankie Percent?

In Movie to Movie (and similar games like Cine2Nerdle), players connect films by finding actors who appeared in both. The "Swankie%" strategy routes paths through the film *Nomadland* (2020), featuring Charlene Swankie - a real-life nomad who played herself in the Oscar-winning film. This is the only movie she has appeared in.

## How It Works

### The Algorithm

The solver uses **bidirectional BFS** (breadth-first search) to find the shortest path between two movies:

1. **Direct Mode**: Searches from both movies simultaneously until the frontiers meet
2. **Swankie Mode**: Routes through Nomadland, ensuring Swankie appears in the path
   - First finds a path from the start movie to Nomadland
   - Then finds a path from Nomadland to the end movie
   - Optionally prevents using the same actor to enter and exit Nomadland

Bidirectional search is much faster than one-directional BFS because it explores fewer nodes - the search space grows exponentially with depth, so meeting in the middle dramatically reduces the total nodes explored.

### Settings

The solver includes culling options to focus on well-known actors and popular films:

- **Cast Limit** (default: 15): Maximum number of actors to consider per movie, sorted by billing order
- **Movie Percent** (default: 50%): Only consider the top X% of an actor's filmography by popularity
- **Movie Floor** (default: 5): Minimum number of movies to consider per actor, regardless of the percent setting

Lower values = faster searches but might miss obscure connections. Higher values = more thorough but slower.

## CLI

There's also a command-line tool that automatically solves and plays puzzles via Playwright browser automation. See the [CLI README](./cli/README.md) for details.

```bash
# Play today's daily challenge
swankie daily
```

There's also a [Claude Code skill](./.claude/skills/swankie/SKILL.md) for solving puzzles via natural language.

## Getting Started

1. Get a [TMDB API key](https://www.themoviedb.org/settings/api)
2. Create `.env.local` with your key:
   ```
   TMDB_API_KEY=your_api_key_here
   ```
3. Install dependencies and run:
   ```bash
   bun install
   bun dev
   ```
4. Open [http://localhost:3000](http://localhost:3000)

## Acknowledgments

This project exists thanks to:

- [Movie to Movie](https://movietomovie.com/) - the game this solver is built for
- [Northernlion](https://www.youtube.com/@Northernlion) - for popularizing the Swankie% strategy
- [Nomadland](https://en.wikipedia.org/wiki/Nomadland_(film))
  - [Chloe Zhao](https://en.wikipedia.org/wiki/Chlo%C3%A9_Zhao) - Director
  - [Frances McDormand](https://en.wikipedia.org/wiki/Frances_McDormand) - Lead actress
  - [David Strathairn](https://en.wikipedia.org/wiki/David_Strathairn) - Supporting actor
  - [Charlene Swankie](https://en.wikipedia.org/wiki/Charlene_Swankie) - Real nomad
- [TMDB](https://www.themoviedb.org/) - for the movie and cast data API
