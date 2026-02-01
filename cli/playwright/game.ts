import { chromium, Browser, Page } from 'playwright'
import { SELECTORS, URLS } from './selectors'
import type { Challenge } from '../types'
import { MovieGraph } from '../../src/lib/graph'

// Re-export MovieGraph for convenience
export { MovieGraph }

export interface GameOptions {
  headless: boolean
}

export class GamePlayer {
  private browser: Browser | null = null
  private page: Page | null = null
  private options: GameOptions

  constructor(options: GameOptions) {
    this.options = options
  }

  async launch(): Promise<void> {
    this.browser = await chromium.launch({
      headless: this.options.headless,
      slowMo: this.options.headless ? 0 : 100, // Slow down for visibility when headed
    })
    this.page = await this.browser.newPage()
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close()
      this.browser = null
      this.page = null
    }
  }

  async navigateToDaily(): Promise<Challenge> {
    if (!this.page) throw new Error('Browser not launched')

    await this.page.goto(URLS.home)
    await this.page.click(SELECTORS.dailyChallengeButton)
    await this.page.waitForURL(/\/play\/\d+\/\d+/)
    await this.dismissTooltip()

    return this.extractChallengeFromUrl()
  }

  async navigateToRandom(): Promise<Challenge> {
    if (!this.page) throw new Error('Browser not launched')

    await this.page.goto(URLS.past)
    await this.page.click(SELECTORS.randomChallengeButton)
    await this.page.waitForURL(/\/play\/\d+\/\d+/)
    await this.dismissTooltip()

    return this.extractChallengeFromUrl()
  }

  async navigateToPast(challengeNumber: number): Promise<Challenge> {
    if (!this.page) throw new Error('Browser not launched')

    await this.page.goto(URLS.past)
    // Click on the specific past challenge
    // The past page lists challenges - we need to find and click the right one
    const challenges = await this.page.locator('[href*="/play/"]').all()
    if (challengeNumber > challenges.length) {
      throw new Error(`Past challenge #${challengeNumber} not found (only ${challenges.length} available)`)
    }
    await challenges[challengeNumber - 1].click()
    await this.page.waitForURL(/\/play\/\d+\/\d+/)
    await this.dismissTooltip()

    return this.extractChallengeFromUrl()
  }

  async navigateToPlay(startId: number, endId: number): Promise<Challenge> {
    if (!this.page) throw new Error('Browser not launched')

    await this.page.goto(URLS.play(startId, endId), { waitUntil: 'domcontentloaded' })
    // Wait for the filter input to appear, indicating the page has loaded
    await this.page.locator(SELECTORS.filterInput).waitFor({ state: 'visible', timeout: 30000 })
    await this.dismissTooltip()

    return { startId, endId }
  }

  private extractChallengeFromUrl(): Challenge {
    if (!this.page) throw new Error('Browser not launched')

    const url = this.page.url()
    const match = url.match(/\/play\/(\d+)\/(\d+)/)
    if (!match) throw new Error(`Could not extract IDs from URL: ${url}`)

    return {
      startId: parseInt(match[1]),
      endId: parseInt(match[2]),
    }
  }

  private async dismissTooltip(): Promise<void> {
    if (!this.page) return

    try {
      // First wait for the game to fully load (filter input visible)
      await this.page.locator(SELECTORS.filterInput).waitFor({ state: 'visible', timeout: 10000 })

      // Now wait for the tooltip to appear - it shows up quickly after the game loads
      const tooltip = this.page.locator(SELECTORS.tooltipCloseButton)
      await tooltip.waitFor({ state: 'visible', timeout: 1000 })
      await tooltip.click()
      console.log('Dismissed direction tooltip')
      await this.page.waitForTimeout(300)
    } catch {
      // Tooltip may not appear (e.g., user has seen it before), that's fine
    }
  }

  async playPath(path: string[], graph: MovieGraph, endMovieId: number): Promise<void> {
    if (!this.page) throw new Error('Browser not launched')

    const endNodeId = MovieGraph.movieId(endMovieId)

    // Path alternates: movie -> actor -> movie -> actor -> movie
    // We start at the first movie, so we need to click actors and movies alternately
    // Skip the first node (starting movie) - we're already there
    for (let i = 1; i < path.length; i++) {
      const nodeId = path[i]
      const nodeInfo = graph.getNodeInfo(nodeId)

      if (!nodeInfo) {
        throw new Error(`Node info not found for ${nodeId}`)
      }

      await this.selectItem(nodeInfo.name, nodeInfo.year)

      // Small delay between selections for page to update
      await this.page.waitForTimeout(500)

      // If we just clicked on the end movie, we're done!
      // The Swankie path may continue with Swankie -> Nomadland but the game ends at the target
      if (nodeId === endNodeId) {
        console.log('Reached target movie!')
        break
      }
    }

    // Wait a moment at the end to see the result
    await this.page.waitForTimeout(2000)
  }

  private async selectItem(name: string, year?: number): Promise<void> {
    if (!this.page) throw new Error('Browser not launched')

    const filterInput = this.page.locator(SELECTORS.filterInput)

    // Wait for filter input to be visible
    await filterInput.waitFor({ state: 'visible', timeout: 10000 })

    await filterInput.clear()
    await filterInput.fill(name)
    await this.page.waitForTimeout(500)

    // Movies on movietomovie.com display as "Title (Year)"
    // If we have a year, search for the exact "Title (Year)" format to avoid ambiguity
    // (e.g., "Christine (1983)" vs "Christine (2016)")
    if (year) {
      const nameWithYear = `${name} (${year})`
      const itemWithYear = this.page.getByText(nameWithYear, { exact: true })

      try {
        await itemWithYear.waitFor({ state: 'visible', timeout: 3000 })
        await itemWithYear.click()
        return
      } catch {
        // Year-specific match failed, fall through to other strategies
      }
    }

    // Look for items that start with our name (to avoid matching substrings in other titles)
    const item = this.page.getByText(new RegExp(`^${this.escapeRegex(name)}(\\s|$|\\s\\()`)).first()

    try {
      await item.waitFor({ state: 'visible', timeout: 5000 })
      await item.click()
    } catch {
      // If exact match fails, try a more permissive search
      console.log(`Could not find exact match for "${name}", trying partial match...`)
      const partialItem = this.page.getByText(name, { exact: false }).first()
      await partialItem.waitFor({ state: 'visible', timeout: 5000 })
      await partialItem.click()
    }
  }

  private escapeRegex(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  }
}
