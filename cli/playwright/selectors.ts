// Selectors for movietomovie.com game elements
export const SELECTORS = {
  // Filter input for searching actors/movies
  filterInput: 'input[placeholder*="Filter"]',

  // Selectable items in the grid (actors or movies)
  // Items contain both an image and text with the name
  itemGrid: '[class*="grid"]',

  // Individual clickable items - these have the actor/movie name as text
  // We'll search by text content after filtering
  item: (name: string) => `text="${name}"`,

  // The game header shows current progress
  header: 'header',

  // Daily challenge button on homepage
  dailyChallengeButton: 'text="Try the daily challenge"',

  // Random challenge button on /past page
  randomChallengeButton: 'text="Random Challenge"',

  // Past challenges list items
  pastChallengeItem: (index: number) => `[data-challenge="${index}"]`,

  // Tooltip close button (the 'x' icon in the direction hint tooltip)
  // It's a span with class "close" inside the tooltip div
  tooltipCloseButton: '.tooltip .close',
}

// URL patterns
export const URLS = {
  home: 'https://movietomovie.com/',
  play: (startId: number, endId: number) => `https://movietomovie.com/play/${startId}/${endId}`,
  past: 'https://movietomovie.com/past',
}
