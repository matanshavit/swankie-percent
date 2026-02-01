import { Command } from 'commander'
import type { GlobalOptions } from '../types'
import { GamePlayer } from '../playwright/game'
import { solve } from '../solve'

export const randomCommand = new Command('random')
  .description('Play a random past challenge')
  .action(async (options: GlobalOptions, command: Command) => {
    const globalOpts = command.optsWithGlobals<GlobalOptions>()

    const game = new GamePlayer({ headless: globalOpts.headless })

    try {
      console.log('Launching browser...')
      await game.launch()

      console.log('Navigating to random challenge...')
      const challenge = await game.navigateToRandom()
      console.log(`Challenge: ${challenge.startId} → ${challenge.endId}`)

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
