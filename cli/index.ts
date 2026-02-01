import { Command } from 'commander'
import { config } from 'dotenv'
import { dailyCommand } from './commands/daily'
import { randomCommand } from './commands/random'
import { playCommand } from './commands/play'
import { pastCommand } from './commands/past'

// Load .env file
config()

const program = new Command()

program
  .name('swankie')
  .description('Solve and play Movie to Movie puzzles using the Swankie % strategy')
  .version('0.1.0')

// Global options (inherited by all commands)
program
  .option('--direct', 'Use direct path (skip Swankie routing)', false)
  .option('--all-paths', 'Find all tied paths and let user pick', false)
  .option('--headless', 'Run browser in headless mode', false)
  .option('--no-keep-open', 'Close browser after completion')
  .option('--cast-limit <n>', 'Max actors per movie', '20')
  .option('--movie-percent <n>', 'Top % of actor filmography', '50')
  .option('--movie-floor <n>', 'Minimum movies per actor', '15')

program.addCommand(dailyCommand)
program.addCommand(randomCommand)
program.addCommand(playCommand)
program.addCommand(pastCommand)

// Validate TMDB API key before running commands
if (!process.env.TMDB_API_KEY) {
  console.error('Error: TMDB_API_KEY environment variable not set')
  console.error('Please add your TMDB API key to .env file:')
  console.error('  TMDB_API_KEY=your_key_here')
  process.exit(1)
}

// Graceful Ctrl+C handling
process.on('SIGINT', () => {
  console.log('\nInterrupted. Cleaning up...')
  process.exit(0)
})

program.parse()
