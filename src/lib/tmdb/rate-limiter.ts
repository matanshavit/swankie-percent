const RATE_LIMIT_PER_SECOND = 40

export class RateLimiter {
  private requestTimes: number[] = []

  async acquire(): Promise<void> {
    const now = Date.now()
    // Remove requests older than 1 second
    this.requestTimes = this.requestTimes.filter((t) => now - t < 1000)

    if (this.requestTimes.length >= RATE_LIMIT_PER_SECOND) {
      const sleepTime = 1000 - (now - this.requestTimes[0])
      if (sleepTime > 0) {
        await new Promise((resolve) => setTimeout(resolve, sleepTime))
      }
    }

    this.requestTimes.push(Date.now())
  }
}
