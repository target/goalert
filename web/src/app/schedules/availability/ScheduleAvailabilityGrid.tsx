import React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  ToggleButton,
  Tooltip,
  Typography,
} from '@mui/material'
import { Check, QuestionMark, Remove } from '@mui/icons-material'
import { fmtDay, fmtFull } from './util'

export interface GridShift {
  id: string
  start: string
  end: string
}

export interface GridResponse {
  userID: string
  user?: { id: string; name: string } | null
  respondedAt?: string | null
  comment: string
  availableShiftIDs: ReadonlyArray<string>
}

export type ScheduleAvailabilityGridProps = {
  zone: string
  shifts: ReadonlyArray<GridShift>
  responses: ReadonlyArray<GridResponse>

  // picks maps a shift ID to the ID of the user chosen for it
  picks: Readonly<Record<string, string>>

  // onChange is called with the new picks, if unset the grid is read-only
  onChange?: (picks: Record<string, string>) => void
  disabled?: boolean
}

export const userName = (r: GridResponse): string =>
  r.user?.name ?? 'Unknown User'

/*
 * ScheduleAvailabilityGrid shows which users can cover which shifts, and
 * allows picking a single user for each shift.
 */
export default function ScheduleAvailabilityGrid(
  props: ScheduleAvailabilityGridProps,
): JSX.Element {
  const { zone, shifts, responses, picks } = props

  const pickedCount = (userID: string): number =>
    Object.values(picks).filter((id) => id === userID).length
  const canCover = (shiftID: string): number =>
    responses.filter((r) => r.availableShiftIDs.includes(shiftID)).length

  return (
    <TableContainer>
      <Table size='small' data-cy='availability-grid'>
        <TableHead>
          <TableRow>
            <TableCell>User</TableCell>
            {shifts.map((shift) => (
              <Tooltip
                key={shift.id}
                title={`${fmtFull(shift.start, zone)} until ${fmtFull(
                  shift.end,
                  zone,
                )}`}
              >
                <TableCell align='center' sx={{ px: 1, whiteSpace: 'nowrap' }}>
                  {fmtDay(shift.start, zone)}
                </TableCell>
              </Tooltip>
            ))}
            <TableCell align='center' sx={{ px: 1 }}>
              Shifts
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {responses.map((r) => (
            <TableRow key={r.userID} hover>
              <TableCell
                component='th'
                scope='row'
                sx={{ minWidth: 140, width: 190 }}
              >
                <span style={{ whiteSpace: 'nowrap' }}>{userName(r)}</span>
                <Typography
                  variant='caption'
                  color='textSecondary'
                  component='div'
                >
                  {r.respondedAt ? r.comment : 'No answer yet'}
                </Typography>
              </TableCell>
              {shifts.map((shift) => {
                const available = r.availableShiftIDs.includes(shift.id)
                const selected = picks[shift.id] === r.userID
                const state = available
                  ? 'available'
                  : r.respondedAt
                    ? 'not available'
                    : 'no answer'

                return (
                  <TableCell key={shift.id} align='center' padding='none'>
                    <ToggleButton
                      size='small'
                      value={r.userID}
                      selected={selected}
                      color={available ? 'primary' : 'warning'}
                      disabled={
                        props.disabled || (!props.onChange && !selected)
                      }
                      aria-label={`${userName(r)}, ${fmtDay(
                        shift.start,
                        zone,
                      )}, ${state}`}
                      sx={(theme) => {
                        const color = available
                          ? theme.palette.primary
                          : theme.palette.warning
                        return {
                          m: 0.5,
                          border: available || selected ? undefined : 'none',
                          '&.Mui-disabled': {
                            border: available ? undefined : 'none',
                          },
                          '&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-disabled':
                            {
                              backgroundColor: color.main,
                              color: color.contrastText,
                            },
                        }
                      }}
                      onChange={() => {
                        if (!props.onChange) return
                        const newPicks = { ...picks }
                        if (selected) delete newPicks[shift.id]
                        else newPicks[shift.id] = r.userID
                        props.onChange(newPicks)
                      }}
                    >
                      {available && <Check fontSize='small' />}
                      {!available && r.respondedAt && (
                        <Remove
                          fontSize='small'
                          color={selected ? 'inherit' : 'disabled'}
                        />
                      )}
                      {!available && !r.respondedAt && (
                        <QuestionMark
                          fontSize='small'
                          color={selected ? 'inherit' : 'disabled'}
                        />
                      )}
                    </ToggleButton>
                  </TableCell>
                )
              })}
              <TableCell align='center' sx={{ px: 1 }}>
                {pickedCount(r.userID)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell>Can cover</TableCell>
            {shifts.map((shift) => (
              <TableCell key={shift.id} align='center' sx={{ px: 1 }}>
                {canCover(shift.id)}
              </TableCell>
            ))}
            <TableCell />
          </TableRow>
          <TableRow>
            <TableCell>On call</TableCell>
            {shifts.map((shift) => {
              const r = responses.find((r) => r.userID === picks[shift.id])
              return (
                <TableCell key={shift.id} align='center' sx={{ px: 1 }}>
                  <Typography
                    variant='body2'
                    color={r ? 'textPrimary' : 'textSecondary'}
                  >
                    {r ? userName(r) : 'Not set'}
                  </Typography>
                </TableCell>
              )
            })}
            <TableCell />
          </TableRow>
        </TableFooter>
      </Table>
    </TableContainer>
  )
}
