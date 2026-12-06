import React, {
  useContext,
  useState,
  MouseEvent,
  KeyboardEvent,
  Suspense,
} from 'react'
import { Button, Typography } from '../../ui'
import { DateTime } from 'luxon'
import { OverrideDialogContext } from '../../schedules/ScheduleDetails'
import CardActions from '../../details/CardActions'
import { Delete, Edit } from '../../icons'
import ScheduleOverrideEditDialog from '../../schedules/ScheduleOverrideEditDialog'
import ScheduleOverrideDeleteDialog from '../../schedules/ScheduleOverrideDeleteDialog'
import { User } from '../../../schema'
import {
  OverrideEvent,
  ScheduleCalendarEvent,
  TempSchedEvent,
  TempSchedShiftEvent,
  OnCallShiftEvent,
} from './Calendar'
import AppLink from '../AppLink'

/*
 * The tooltip panel is positioned absolutely, so it needs the scroll box
 * (`ga-calendar-scroll relative` in `Calendar.tsx`) to be its containing block.
 * Anchoring it there rather than portalling to `document.body` keeps
 * `data-cy='shift-tooltip'` in the same subtree as the event bar, which is what
 * cypress's `.find('[data-cy="card-actions"]')` relies on. MUI's `Popover`
 * needed a theme plus an anchor element; positioning classes do the same job.
 *
 * Sizing uses `w-full max-w-[275px]` rather than `w-[min(...)]` because the
 * esbuild Tailwind scanner splits each file on anything that cannot appear in a
 * class name — `(`, `)`, `,` and spaces all separate — so a multi-token
 * arbitrary value is never matched as a single candidate.
 */
const TOOLTIP_CLASSES =
  'absolute left-1/2 top-full z-40 mt-1 w-full max-w-[275px] ' +
  '-translate-x-1/2 rounded-lg border border-line bg-surface p-2 shadow-lg'

interface ScheduleCalendarEventWrapperProps {
  children: JSX.Element
  event: ScheduleCalendarEvent
  showScheduleLink?: boolean
}

export default function ScheduleCalendarEventWrapper({
  children,
  event,
  showScheduleLink,
}: ScheduleCalendarEventWrapperProps): JSX.Element {
  /*
   * `anchorEl` is no longer read (the panel is positioned with classes rather
   * than anchored to a MUI portal), but the click/keydown handlers still set it
   * so `open` keeps MUI's "the panel exists only while an event is selected"
   * semantics and re-clicking a different event re-opens the panel.
   */
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null)

  const [showEditDialog, setShowEditDialog] = useState('')
  const [showDeleteDialog, setShowDeleteDialog] = useState('')

  const { setOverrideDialog, onEditTempSched, onDeleteTempSched } = useContext(
    OverrideDialogContext,
  )
  const open = Boolean(anchorEl)
  const id = open ? 'shift-popover' : undefined

  function handleClick(e: MouseEvent<HTMLButtonElement>): void {
    setAnchorEl(e.currentTarget)
  }

  function handleCloseShiftInfo(): void {
    setAnchorEl(null)
  }

  function handleKeyDown(e: KeyboardEvent<HTMLButtonElement>): void {
    if (e.key === 'Enter' || e.key === ' ') {
      setAnchorEl(e.currentTarget)
    }
  }

  function handleShowOverrideForm(calEvent: OnCallShiftEvent): void {
    handleCloseShiftInfo()

    setOverrideDialog({
      variantOptions: ['replace', 'remove'],
      removeUserReadOnly: true,
      defaultValue: {
        start: event.start.toISOString(),
        end: event.end.toISOString(),
        removeUserID: calEvent.userID,
      },
    })
  }

  function renderTempSchedButtons(
    calEvent: TempSchedEvent | TempSchedShiftEvent,
  ): JSX.Element {
    // don't display actions on events in the past
    if (DateTime.fromJSDate(calEvent.end) <= DateTime.utc()) {
      return <React.Fragment />
    }

    return (
      <div className='w-full'>
        <CardActions
          secondaryActions={[
            {
              icon: <Edit className='h-4 w-4' data-cy='edit-temp-sched' />,
              label: 'Edit',
              handleOnClick: () => onEditTempSched(calEvent.tempSched),
            },
            {
              icon: <Delete className='h-4 w-4' data-cy='delete-temp-sched' />,
              label: 'Delete',
              handleOnClick: () => onDeleteTempSched(calEvent.tempSched),
            },
          ]}
        />
      </div>
    )
  }

  function renderOverrideButtons(calEvent: OverrideEvent): JSX.Element {
    return (
      <div className='w-full'>
        <CardActions
          secondaryActions={[
            {
              icon: <Edit className='h-4 w-4' />,
              label: 'Edit',
              handleOnClick: () => {
                handleCloseShiftInfo()
                setShowEditDialog(calEvent.override.id)
              },
            },
            {
              icon: <Delete className='h-4 w-4' />,
              label: 'Delete',
              handleOnClick: () => {
                handleCloseShiftInfo()
                setShowDeleteDialog(calEvent.override.id)
              },
            },
          ]}
        />
      </div>
    )
  }

  function renderShiftButtons(calEvent: OnCallShiftEvent): JSX.Element {
    return (
      <div className='flex w-full items-center justify-end gap-2'>
        <Button
          data-cy='override'
          onClick={(): void => handleShowOverrideForm(calEvent)}
          size='small'
          title={`Temporarily remove ${calEvent.title} from this schedule`}
          variant='contained'
        >
          Override Shift
        </Button>
      </div>
    )
  }

  function renderButtons(): JSX.Element {
    if (showScheduleLink) {
      const targetID = event?.targetID ?? ''
      return (
        <div className='flex w-full items-center justify-end gap-2'>
          <AppLink
            className='ga-btn ga-btn-primary'
            to={`/schedules/${targetID}`}
          >
            Visit Schedule
          </AppLink>
        </div>
      )
    }
    if (DateTime.fromJSDate(event.end) <= DateTime.utc())
      return <React.Fragment />
    if (event.type === 'tempSched')
      return renderTempSchedButtons(event as TempSchedEvent)
    if (event.type === 'tempSchedShift')
      return renderTempSchedButtons(event as TempSchedShiftEvent)
    if (event.type === 'override')
      return renderOverrideButtons(event as OverrideEvent)

    return renderShiftButtons(event as OnCallShiftEvent)
  }

  function renderOverrideDescription(calEvent: OverrideEvent): JSX.Element {
    const getDesc = (addUser?: User, removeUser?: User): JSX.Element => {
      if (addUser && removeUser)
        return (
          <React.Fragment>
            <b>{addUser.name}</b> replaces <b>{removeUser.name}</b>.
          </React.Fragment>
        )
      if (addUser)
        return (
          <React.Fragment>
            Adds <b>{addUser.name}</b>.
          </React.Fragment>
        )
      if (removeUser)
        return (
          <React.Fragment>
            Removes <b>{removeUser.name}</b>.
          </React.Fragment>
        )

      return <React.Fragment />
    }

    return (
      <div className='w-full'>
        <Typography variant='body2'>
          {getDesc(
            calEvent.override.addUser ?? undefined,
            calEvent.override.removeUser ?? undefined,
          )}
        </Typography>
      </div>
    )
  }

  /*
   * Renders an interactive tooltip when selecting
   * an event in the calendar that will show
   * the full shift start and end date times, as
   * well as the controls relevant to the event.
   */
  function renderShiftInfo(): JSX.Element {
    const fmt = (date: Date): string =>
      DateTime.fromJSDate(date).toLocaleString(DateTime.DATETIME_FULL)

    return (
      <div className='flex flex-col gap-2'>
        <div className='w-full'>
          <Typography variant='body2'>
            <b>{showScheduleLink ? event?.user?.name : event?.targetName}</b>
          </Typography>
        </div>
        {event.type === 'override' &&
          renderOverrideDescription(event as OverrideEvent)}
        <div className='w-full'>
          <Typography variant='body2'>
            {`${fmt(event.start)}  –  ${fmt(event.end)}`}
          </Typography>
        </div>
        {renderButtons()}
      </div>
    )
  }

  return (
    <React.Fragment>
      {open && (
        <div
          aria-describedby={id}
          className={TOOLTIP_CLASSES}
          data-cy='shift-tooltip'
          id={id}
          role='tooltip'
        >
          {renderShiftInfo()}
        </div>
      )}
      {React.cloneElement(children, {
        tabIndex: 0,
        onClick: handleClick,
        onKeyDown: handleKeyDown,
        role: 'button',
        'aria-pressed': open,
        'aria-describedby': id,
      })}
      <Suspense>
        {showEditDialog && (
          <ScheduleOverrideEditDialog
            overrideID={showEditDialog}
            onClose={(): void => setShowEditDialog('')}
          />
        )}
        {showDeleteDialog && (
          <ScheduleOverrideDeleteDialog
            overrideID={showDeleteDialog}
            onClose={(): void => setShowDeleteDialog('')}
          />
        )}
      </Suspense>
    </React.Fragment>
  )
}
