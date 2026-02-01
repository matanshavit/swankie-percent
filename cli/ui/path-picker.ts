import prompts from 'prompts'
import type { MovieGraph } from '../../src/lib/graph'

export async function pickPath(paths: string[][], graph: MovieGraph): Promise<string[]> {
  if (paths.length === 1) {
    return paths[0]
  }

  // Format paths for display
  const choices = paths.map((path, index) => {
    const names = path.map(nodeId => {
      const info = graph.getNodeInfo(nodeId)
      return info ? info.name : nodeId
    })
    // Show abbreviated path: Movie1 -> Actor1 -> Movie2 -> ...
    const abbreviated = names.length > 7
      ? [...names.slice(0, 3), '...', ...names.slice(-3)].join(' → ')
      : names.join(' → ')
    return {
      title: `Path ${index + 1}: ${abbreviated}`,
      value: index,
    }
  })

  const response = await prompts({
    type: 'select',
    name: 'pathIndex',
    message: `Found ${paths.length} paths with same degree. Choose one:`,
    choices,
  })

  if (response.pathIndex === undefined) {
    // User cancelled
    process.exit(0)
  }

  return paths[response.pathIndex]
}
