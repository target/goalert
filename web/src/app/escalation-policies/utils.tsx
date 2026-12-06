import React from 'react'
import { Notice } from '../details/Notices'
import { Checkbox } from '../ui'

export function getNotice(
  hasSubmitted: boolean,
  hasConfirmed: boolean,
  setHasConfirmed: (b: boolean) => void,
): Notice[] {
  if (!hasSubmitted) return []

  return [
    {
      type: 'WARNING',
      message: 'No destinations',
      details:
        'If you submit with no destinations, nothing will happen on this step',
      action: (
        <Checkbox
          checked={hasConfirmed}
          onChange={() => setHasConfirmed(!hasConfirmed)}
          label='I acknowledge the impact of this'
        />
      ),
    },
  ]
}
