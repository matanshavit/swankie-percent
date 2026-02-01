import { SolveProgress } from '@/types'

interface ProgressDisplayProps {
  progress: SolveProgress | null
  isSearching: boolean
}

export function ProgressDisplay({ progress, isSearching }: ProgressDisplayProps) {
  if (!isSearching) return null

  return (
    <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 border border-gray-200 dark:border-gray-600">
      <div className="flex items-center gap-3">
        <div className="animate-spin h-5 w-5 border-2 border-blue-500 border-t-transparent rounded-full" />
        <div>
          <p className="font-medium text-gray-700 dark:text-gray-300">
            {progress?.phase || 'Starting search...'}
          </p>
          {progress && (
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Explored {progress.nodesExplored} nodes • Queue: {progress.queueSize}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
