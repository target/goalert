import React, { MutableRefObject } from 'react'
import { FlatListItemOptions } from './FlatList'
import FlatListItem from './FlatListItem'
import { Announcements, UniqueIdentifier } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import {
  useSortable,
  defaultAnimateLayoutChanges,
  AnimateLayoutChanges,
} from '@dnd-kit/sortable'
import { Button } from '../ui'
import { DragHandle } from '../icons'

export function getAnnouncements(
  items: string[],
  isFirstAnnouncement: MutableRefObject<boolean>,
): Announcements {
  const getPosition = (id: UniqueIdentifier): number => {
    return items.indexOf(id.toString()) + 1
  }

  return {
    onDragStart({ active: { id } }) {
      return `Picked up sortable item ${getPosition(
        id,
      )}. Sortable item ${getPosition(id)} is in position ${getPosition(
        id,
      )} of ${items.length}`
    },
    onDragOver({ active, over }) {
      // onDragOver is called right after onDragStart, cancel first run here
      // in favor of the pickup announcement
      if (isFirstAnnouncement.current) {
        isFirstAnnouncement.current = false
        return
      }

      if (over) {
        return `Sortable item ${getPosition(
          active.id,
        )} was moved into position ${getPosition(over.id)} of ${items.length}`
      }
    },
    onDragEnd({ active, over }) {
      if (over) {
        return `Sortable item ${getPosition(
          active.id,
        )} was dropped at position ${getPosition(over.id)} of ${items.length}`
      }
    },
    onDragCancel({ active: { id } }) {
      return `Sorting was cancelled. Sortable item ${id} was dropped and returned to position ${getPosition(
        id,
      )} of ${items.length}.`
    },
  }
}

const animateLayoutChanges: AnimateLayoutChanges = (args) =>
  args.isSorting || args.wasDragging ? defaultAnimateLayoutChanges(args) : true

interface DraggableListItemProps {
  id: string
  index: number
  item: FlatListItemOptions
}

/**
 * A `FlatListItem` wrapped in a dnd-kit sortable.
 *
 * The drag handle is positioned over the row's left padding, so the row itself
 * stays fully tappable while the handle is what keyboard and pointer users
 * grab. While dragging, the row is raised above its neighbours (the list is a
 * CSS grid, which is what keeps the stacking context sane) and given the
 * surface colour so it does not show the row underneath.
 */
export function DraggableListItem({
  id,
  index,
  item,
}: DraggableListItemProps): React.JSX.Element {
  const {
    attributes,
    isDragging,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    animateLayoutChanges,
    id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        // Opaque while dragging so the row underneath does not show through.
        backgroundColor: isDragging ? 'var(--color-surface)' : undefined,
        zIndex: isDragging ? 9001 : 1,
      }}
      {...attributes}
      className='relative flex w-full'
    >
      <div className='ga-drag-handle'>
        <Button
          variant='outlined'
          size='small'
          id={'drag-' + index}
          aria-label={`Drag item ${index + 1}`}
          className='cursor-drag p-0.5'
          {...listeners}
        >
          <DragHandle />
        </Button>
      </div>

      <div className='w-full'>
        <FlatListItem index={index} item={{ ...item, draggable: true }} />
      </div>
    </div>
  )
}
