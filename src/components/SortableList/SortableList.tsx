import type { ReactNode } from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import styles from './SortableList.module.scss'

const MODIFIERS = [restrictToVerticalAxis, restrictToParentElement]

type SortableRowProps = {
  id: string
  className?: string
  children: (handle: ReactNode) => ReactNode
}

// Owns the <li>, the drag handle, and the transform; hands the pre-wired handle
// back to the caller so it can place it anywhere in the row.
const SortableRow = ({ id, className, children }: SortableRowProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id })

  const handle = (
    <button
      type="button"
      className={styles.handle}
      aria-label="Drag to reorder"
      {...attributes}
      {...listeners}
    >
      ⠿
    </button>
  )

  return (
    <li
      ref={setNodeRef}
      className={className}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
      }}
    >
      {children(handle)}
    </li>
  )
}

type SortableListProps<T> = {
  items: T[]
  getId: (item: T) => string
  onReorder: (from: number, to: number) => void
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode
  className?: string
  itemClassName?: string
}

// Vertical drag-to-reorder list. Reorders by index so callers keep their own
// data-remapping logic (e.g. owner indices) in one place.
export const SortableList = <T,>({
  items,
  getId,
  onReorder,
  renderItem,
  className,
  itemClassName,
}: SortableListProps<T>) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
  )
  const ids = items.map(getId)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    onReorder(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      modifiers={MODIFIERS}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className={className}>
          {items.map((item, index) => (
            <SortableRow key={getId(item)} id={getId(item)} className={itemClassName}>
              {(handle) => renderItem(item, index, handle)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}
