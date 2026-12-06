import React, { MouseEventHandler } from 'react'
import { Button, ButtonProps, IconButton, Tooltip } from '../ui'

interface CardActionProps {
  primaryActions?: Array<Action | JSX.Element>
  secondaryActions?: Array<Action | JSX.Element>
}

interface ActionProps {
  action: Action
  secondary?: boolean // if true, renders right-aligned as an icon button
}

export type Action = {
  label: string // primary button text, use for a tooltip if secondary action
  handleOnClick: MouseEventHandler<HTMLButtonElement>
  icon?: React.JSX.Element // if true, adds a start icon to a button with text
  ButtonProps?: ButtonProps
}

// `Action.ButtonProps` may carry `Button`-only props (`size="large"`,
// `variant`, ...), so the icon-button branch spreads a narrowed subset.
function ActionButton(p: ActionProps): React.JSX.Element {
  const { action, secondary } = p
  if (secondary && action.icon) {
    // wrapping button in span so tooltip can still
    // render when hovering over disabled buttons
    return (
      <Tooltip title={action.label} placement='top'>
        <span>
          <IconButton
            aria-label={action.label}
            onClick={action.handleOnClick}
            {...(action.ButtonProps as React.ComponentProps<typeof IconButton>)}
          >
            {action.icon}
          </IconButton>
        </span>
      </Tooltip>
    )
  }

  return (
    <Button
      onClick={action.handleOnClick}
      startIcon={action.icon}
      variant='contained'
      {...action.ButtonProps}
    >
      {action.label}
    </Button>
  )
}

function renderAction(
  action: Action | JSX.Element,
  key: string,
  secondary?: boolean,
): React.JSX.Element {
  if ('label' in action && 'handleOnClick' in action) {
    return <ActionButton key={key} action={action} secondary={secondary} />
  }
  return action
}

export default function CardActions(p: CardActionProps): React.JSX.Element {
  let actions: Array<JSX.Element> = []
  if (p.primaryActions) {
    actions = [
      <div
        key='primary-actions-container'
        className='flex w-full flex-wrap items-center gap-2'
      >
        {p.primaryActions.map((a, i) => renderAction(a, 'primary' + i))}
      </div>,
    ]
  }
  if (p.secondaryActions) {
    actions = [
      ...actions,
      <div key='actions-margin' className='mx-auto' />,
      ...p.secondaryActions.map((a, i) =>
        renderAction(a, 'secondary' + i, true),
      ),
    ]
  }

  return (
    <div
      data-cy='card-actions'
      className='flex flex-wrap items-end justify-end gap-2 px-2 pb-2'
    >
      {actions}
    </div>
  )
}
