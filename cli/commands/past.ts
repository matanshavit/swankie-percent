import { Command } from 'commander'
import type { GlobalOptions } from '../types'
import { GamePlayer } from '../playwright/game'
import { solve } from '../solve'

export const pastCommand = new Command('past')
  .description('Play a specific past challenge')
  .argument('<number>', 'Past challenge number')
  .action(async (number: string, options: GlobalOptions, command: Command) => {
    const globalOpts = command.optsWithGlobals<GlobalOptions>()

    const challengeNum = parseInt(number)
    if (isNaN(challengeNum) || challengeNum < 1) {
      console.error('Error: Challenge number must be a positive integer')
      process.exit(1)
    }

    const game = new GamePlayer({ headless: globalOpts.headless })

    try {
      console.log('Launching browser...')
      await game.launch()

      console.log(`Navigating to past challenge #${challengeNum}...`)
      const challenge = await game.navigateToPast(challengeNum)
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
