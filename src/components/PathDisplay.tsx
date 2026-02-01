import { PathNode } from '@/types'

interface PathDisplayProps {
  path: PathNode[]
  index?: number
}

export function PathDisplay({ path, index }: PathDisplayProps) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
      {index !== undefined && (
        <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400 mb-3">Path {index + 1}</h3>
      )}
      <div className="space-y-2">
        {path.map((node, i) => (
          <div key={node.nodeId} className="flex items-center">
            {i > 0 && (
              <div className="w-6 flex justify-center">
                <div className="h-4 w-0.5 bg-gray-300 dark:bg-gray-600" />
              </div>
            )}
            <div
              className={`flex-1 px-3 py-2 rounded-lg ${
                node.isMovie
                  ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800'
                  : 'bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 ml-6'
              }`}
            >
              <span className={node.isMovie ? 'text-blue-700 dark:text-blue-400' : 'text-green-700 dark:text-green-400'}>
                {node.isMovie ? '🎬' : '👤'} {node.name}
                {node.year && <span className="text-gray-500 dark:text-gray-400 ml-1">({node.year})</span>}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
