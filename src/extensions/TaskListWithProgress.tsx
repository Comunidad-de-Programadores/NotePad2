import { TaskList } from '@tiptap/extension-task-list'
import { ReactNodeViewRenderer } from '@tiptap/react'
import { NodeViewWrapper, NodeViewContent } from '@tiptap/react'

// Custom TaskList component with progress counter
function TaskListComponent(props: any) {
  const { node } = props

  // Count total and completed tasks
  const countTasks = () => {
    let total = 0
    let completed = 0

    const traverse = (content: any) => {
      content.forEach((child: any) => {
        if (child.type.name === 'taskItem') {
          total++
          if (child.attrs.checked) {
            completed++
          }
        }
        if (child.content) {
          traverse(child.content)
        }
      })
    }

    traverse(node.content)
    return { total, completed }
  }

  const { total, completed } = countTasks()
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0

  return (
    <NodeViewWrapper>
      {total > 0 && (
        <div className="task-list-progress mb-2 flex items-center gap-3 text-sm text-text-secondary">
          <span>
            {completed} of {total} completed
          </span>
          <div className="flex-1 h-2 bg-surface rounded-full overflow-hidden max-w-xs">
            <div
              className="h-full bg-accent transition-all duration-300"
              style={{ width: `${percentage}%` }}
            />
          </div>
          <span className="font-medium">{percentage}%</span>
        </div>
      )}
      <NodeViewContent as="div" data-type="taskList" />
    </NodeViewWrapper>
  )
}

// Extend the TaskList extension
export const TaskListWithProgress = TaskList.extend({
  addNodeView() {
    return ReactNodeViewRenderer(TaskListComponent)
  },
})
