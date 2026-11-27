import type { EventPriority } from '../types'

const rank: Record<EventPriority, number> = { low: 0, medium: 1, high: 2 }

/** True if `priority` meets or exceeds the `minimum` threshold. */
export function meetsThreshold(
  priority: EventPriority,
  minimum: EventPriority,
): boolean {
  return rank[priority] >= rank[minimum]
}

export const priorityLabel: Record<EventPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}
