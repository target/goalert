import React, { useState, ReactNode } from 'react'
import { Alert, AlertSeverity, Badge, IconButton } from '../ui'
import { KeyboardArrowDown, KeyboardArrowUp } from '../icons'
import toTitleCase from '../util/toTitleCase'
import {
  NoticeType as SchemaNoticeType,
  NotificationStatus,
} from '../../schema'

export type NoticeType = SchemaNoticeType | AlertSeverity | NotificationStatus
function assertNever(x: never): never {
  throw new Error('Unexpected value: ' + x)
}
export function toSeverity(notice: NoticeType): AlertSeverity {
  switch (notice) {
    case 'success':
    case 'OK':
      return 'success'
    case 'warning':
    case 'WARNING':
    case 'WARN':
      return 'warning'
    case 'error':
    case 'ERROR':
      return 'error'
    case 'info':
    case 'INFO':
      return 'info'
    default:
      assertNever(notice)
  }
}

export interface Notice {
  type: NoticeType
  message: string | JSX.Element
  details?: string | JSX.Element
  endNote?: string | JSX.Element
  action?: React.JSX.Element
}
interface NoticesProps {
  notices?: Notice[]
}

/**
 * A notice's trailing action, plus the "show N more" toggle when several
 * notices are stacked and this is the first of them.
 */
function NoticeAction(props: {
  notice: Notice
  first: boolean
  extra: number
  expanded: boolean
  onToggle: () => void
}): ReactNode {
  const { notice, first, extra, expanded, onToggle } = props

  let toggle: ReactNode = null
  if (first && extra > 0) {
    toggle = (
      <Badge color='primary' badgeContent={extra} invisible={expanded}>
        <IconButton aria-label='Toggle notices' onClick={onToggle}>
          {expanded ? <KeyboardArrowUp /> : <KeyboardArrowDown />}
        </IconButton>
      </Badge>
    )
  }

  if (notice.action === undefined && toggle === null) return null

  return (
    <div className='flex shrink-0 items-center gap-1 self-center'>
      {notice.action}
      {toggle}
    </div>
  )
}

function renderNotice(
  notice: Notice,
  index: number,
  extra: number,
  expanded: boolean,
  onToggle: () => void,
): React.JSX.Element {
  return (
    <div key={index} className='py-1'>
      <Alert severity={toSeverity(notice.type)}>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          <span className='font-semibold'>
            {toTitleCase(String(notice.type))}: {notice.message}
          </span>
          {notice.details}
          {notice.endNote && (
            <span className='block text-right'>{notice.endNote}</span>
          )}
        </div>
        <NoticeAction
          notice={notice}
          first={index === 0}
          extra={extra}
          expanded={expanded}
          onToggle={onToggle}
        />
      </Alert>
    </div>
  )
}

export default function Notices({
  notices = [],
}: NoticesProps): React.JSX.Element | null {
  const [noticesExpanded, setNoticesExpanded] = useState(false)

  if (!notices.length) {
    return null
  }

  const toggle = (): void => setNoticesExpanded(!noticesExpanded)

  return (
    <div className='w-full'>
      {renderNotice(notices[0], 0, notices.length - 1, noticesExpanded, toggle)}
      {noticesExpanded &&
        notices
          .slice(1)
          .map((n, i) => renderNotice(n, i + 1, 0, false, toggle))}
    </div>
  )
}
