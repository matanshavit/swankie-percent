import type { SolverProgress } from '../../src/lib/solver/types'

export class ProgressDisplay {
  private lastPhase = ''

  update(progress: SolverProgress): void {
    // Clear previous line and write new progress
    const line = `[${progress.phase}] Explored: ${progress.nodesExplored} | Queue: ${progress.queueSize}`

    // Only print if phase changed or periodically
    if (progress.phase !== this.lastPhase) {
      console.log(line)
      this.lastPhase = progress.phase
    } else {
      // Update in place
      process.stdout.write(`\r${line}`)
    }
  }

  complete(): void {
    process.stdout.write('\n')
  }
}
