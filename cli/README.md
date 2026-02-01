# Swankie CLI

A command-line tool to automatically solve and play [Movie to Movie](https://movietomovie.com) puzzles using the Swankie % strategy.

## How It Works

The CLI uses bidirectional BFS to find paths through Nomadland/Swankie, then automates playing the solution on movietomovie.com via Playwright browser automation.

## Prerequisites

- Node.js 18+
- TMDB API key (get one at https://www.themoviedb.org/settings/api)

## Setup

1. Install dependencies:
   ```bash
   bun install
   ```

2. Install Playwright browser:
   ```bash
   npx playwright install chromium
   ```

3. Create a `.env` file with your TMDB API key:
   ```
   TMDB_API_KEY=your_key_here
   ```

## Usage

```bash
# Play today's daily challenge
npx tsx cli/index.ts daily

# Play a random past challenge
npx tsx cli/index.ts random

# Play specific movie IDs (TMDB IDs)
npx tsx cli/index.ts play 90 581734

# Play a specific past challenge by number
npx tsx cli/index.ts past 5
```

## Options

| Option | Description |
|--------|-------------|
| `--direct` | Use direct path (skip Swankie routing) |
| `--headless` | Run browser in headless mode |
| `--no-keep-open` | Close browser after completion (default keeps it open) |
| `--all-paths` | Find all tied paths and let user pick |
| `--cast-limit <n>` | Max actors per movie (default: 20) |
| `--movie-percent <n>` | Top % of actor filmography to consider (default: 50) |
| `--movie-floor <n>` | Minimum movies per actor (default: 15) |

## Examples

```bash
# Solve daily challenge using direct path (no Swankie routing)
npx tsx cli/index.ts daily --direct

# Run in headless mode and close browser when done
npx tsx cli/index.ts daily --headless --no-keep-open

# Find all optimal paths and choose one interactively
npx tsx cli/index.ts daily --direct --all-paths
```

## How the Swankie Strategy Works

Instead of finding the shortest direct path between two movies, the Swankie strategy routes through Nomadland via Swankie (who only appears in Nomadland). This often results in a path with more degrees but guarantees you include Swankie in your solution - achieving the "Swankie %" on movietomovie.com.

The solver:
1. Finds a path from the start movie to Nomadland
2. Adds Swankie -> Nomadland to the path
3. Finds a path from Nomadland to the end movie
4. Combines the paths, avoiding repeated actors
