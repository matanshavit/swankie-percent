import type { MovieGraph } from '../../src/lib/graph'

export function displayPath(path: string[], graph: MovieGraph): void {
  console.log('\n=== Solution Path ===\n')

  for (let i = 0; i < path.length; i++) {
    const nodeId = path[i]
    const info = graph.getNodeInfo(nodeId)

    if (!info) {
      console.log(`  ${i + 1}. ${nodeId} (unknown)`)
      continue
    }

    const type = info.isMovie ? '🎬' : '👤'
    const year = info.year ? ` (${info.year})` : ''
    console.log(`  ${i + 1}. ${type} ${info.name}${year}`)
  }

  const degrees = path.filter(id => id.startsWith('p')).length
  console.log(`\nDegrees: ${degrees}`)
  console.log('')
}
