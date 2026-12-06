import React, { useLayoutEffect } from 'react'
import { cx, ListItem, ListItemButton, ListItemIcon, ListItemText } from '../ui'
import AppLink, { AppLinkListItem } from '../util/AppLink'
import { FlatListItemOptions } from './FlatList'

export interface FlatListItemProps {
  item: FlatListItemOptions
  index: number
}

/**
 * One row of a `FlatList`.
 *
 * The whole row is the click target (`ListItemButton`), so the row's padding
 * and hover state cover the icon, the text and the empty space between them.
 */
export default function FlatListItem(
  props: FlatListItemProps,
): React.JSX.Element {
  const {
    highlight,
    selected,
    icon,
    secondaryAction,
    scrollIntoView,
    subText,
    title,
    url,
    draggable,
    disabled,
    onClick,
    primaryText,
    section: _section,
    ...restItemProps
  } = props.item

  const ref = React.useRef<HTMLLIElement>(null)
  useLayoutEffect(() => {
    if (scrollIntoView) {
      ref.current?.scrollIntoView({ block: 'center' })
    }
  }, [scrollIntoView])

  const onClickProps = onClick && {
    onClick,
  }

  // When a URL is provided without a secondaryAction, AppLinkListItem renders
  // an <li> wrapper. In all other cases we need an explicit <ListItem> wrapper
  // so that children of a <ul>/<List> are valid <li> elements.
  const needsLiWrapper = !url || !!secondaryAction

  let linkProps = {}
  if (url) {
    linkProps = {
      component: secondaryAction ? AppLink : AppLinkListItem,
      to: url,
    }
  }

  const button = (
    <ListItemButton
      {...linkProps}
      {...onClickProps}
      {...restItemProps}
      className={cx('w-full items-start', draggable && 'pl-16 sm:pl-[75px]')}
      disabled={disabled}
      selected={highlight || selected}
    >
      {icon && <ListItemIcon tabIndex={-1}>{icon}</ListItemIcon>}
      <ListItemText
        primary={title || primaryText}
        secondary={subText}
        // Sub-text can be long (or a component); let it wrap and keep
        // line breaks the caller wrote.
        className='whitespace-pre-line break-words'
        secondaryTypographyProps={{
          className: 'whitespace-pre-line break-words',
          tabIndex: 0,
          component: typeof subText === 'string' ? 'p' : 'div',
        }}
      />
    </ListItemButton>
  )

  if (!needsLiWrapper) return button

  return (
    <ListItem
      ref={ref}
      disablePadding
      className={cx('relative', secondaryAction && 'pr-14')}
      secondaryAction={secondaryAction}
    >
      {button}
    </ListItem>
  )
}
