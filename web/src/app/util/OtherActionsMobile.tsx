import React from 'react'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import SwipeableDrawer from '@mui/material/SwipeableDrawer'

type Action = {
  label: string
  onClick: () => void
}

type OtherActionsMobileProps = {
  isOpen: boolean
  onClose: () => void
  actions: Action[]
}

export default function OtherActionsMobile({
  isOpen,
  onClose,
  actions,
}: OtherActionsMobileProps): React.ReactElement {
  return (
    <SwipeableDrawer
      anchor='bottom'
      disableDiscovery
      disableSwipeToOpen
      open={isOpen}
      onOpen={() => null}
      onClose={onClose}
      SlideProps={{
        unmountOnExit: true,
      }}
    >
      <List data-cy='mobile-actions' role='menu'>
        {actions.map((o, idx) => (
          <ListItem
            key={idx}
            role='menuitem'
            onClick={() => {
              onClose()
              o.onClick()
            }}
          >
            <ListItemText primary={o.label} />
          </ListItem>
        ))}
      </List>
    </SwipeableDrawer>
  )
}
