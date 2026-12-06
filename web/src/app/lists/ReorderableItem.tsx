import React, { MutableRefObject } from 'react'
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

export type ReorderableItemProps = {
  id: string
  index?: number
  children: React.ReactNode
}

/**
 * A dnd-kit sortable wrapper for an arbitrary child.
 *
 * The drag handle sits in the row's left gutter (see `.ga-drag-handle`), and
 * the content is indented to make room for it. While dragging, the element is
 * raised above its neighbours and given an opaque background so it does not
 * read as translucent.
 */
export function ReorderableItem(
  props: ReorderableItemProps,
): React.JSX.Element {
  const {
    attributes,
    isDragging,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({
    animateLayoutChanges,
    id: props.id,
  })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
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
          id={'drag-' + props.index}
          aria-label={`Drag item ${(props.index ?? 0) + 1}`}
          className='cursor-drag p-0.5'
          {...listeners}
        >
          <DragHandle />
        </Button>
      </div>

      <div className='w-full pl-14 sm:pl-[75px]'>{props.children}</div>
    </div>
  )
}
