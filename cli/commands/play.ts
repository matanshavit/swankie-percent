import { Command } from 'commander'
import type { GlobalOptions } from '../types'
import { GamePlayer } from '../playwright/game'
import { solve } from '../solve'

export const playCommand = new Command('play')
  .description('Play with specific movie IDs')
  .argument('<startId>', 'Starting movie TMDB ID')
  .argument('<endId>', 'Ending movie TMDB ID')
  .action(async (startId: string, endId: string, options: GlobalOptions, command: Command) => {
    const globalOpts = command.optsWithGlobals<GlobalOptions>()

    const challenge = {
      startId: parseInt(startId),
      endId: parseInt(endId),
    }

    if (isNaN(challenge.startId) || isNaN(challenge.endId)) {
      console.error('Error: Movie IDs must be numbers')
      process.exit(1)
    }

    const game = new GamePlayer({ headless: globalOpts.headless })

    try {
      console.log('Launching browser...')
      await game.launch()

      console.log(`Navigating to play/${challenge.startId}/${challenge.endId}...`)
      await game.navigateToPlay(challenge.startId, challenge.endId)

      const result = await solve(challenge, globalOpts)
      if (!result) {
        await game.close()
        process.exit(1)
      }

      console.log('Playing solution...')
      await game.playPath(result.path, result.graph, challenge.endId)

      console.log('Done!')

      if (globalOpts.keepOpen) {
        console.log('\nBrowser kept open. Press Ctrl+C to exit.')
        await new Promise(() => {}) // Wait forever
      }
    } finally {
      await game.close()
    }
  })
