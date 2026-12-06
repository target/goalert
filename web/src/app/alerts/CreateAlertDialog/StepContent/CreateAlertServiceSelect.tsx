import React, { useRef, useState, useEffect, MouseEvent } from 'react'
import { gql, useQuery } from '@apollo/client'
import _ from 'lodash'
import ServiceLabelFilterContainer from '../../../services/ServiceFilterContainer'
import { Add, Search as SearchIcon } from '../../../icons'
import { FavoriteIcon } from '../../../util/SetFavoriteButton'
import { ServiceChip } from '../../../util/ServiceChip'
import getServiceFilters from '../../../util/getServiceFilters'
import { CREATE_ALERT_LIMIT, DEBOUNCE_DELAY } from '../../../config'

import { allErrors } from '../../../util/errutil'
import { Service } from '../../../../schema'
import {
  Chip,
  FormControl,
  FormHelperText,
  FormLabel,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  TextField,
  Typography,
} from '../../../ui'

const query = gql`
  query ($input: ServiceSearchOptions) {
    services(input: $input) {
      nodes {
        id
        name
        isFavorite
      }
    }
  }
`

export interface CreateAlertServiceSelectProps {
  value: string[]
  onChange: (val: string[]) => void
  error?: Error
  only?: string[]
}

export function CreateAlertServiceSelect(
  props: CreateAlertServiceSelectProps,
): React.JSX.Element {
  const { value, onChange } = props

  const [searchQueryInput, setSearchQueryInput] = useState('')
  const [searchUserInput, setSearchUserInput] = useState('')

  const {
    data,
    error: queryError,
    loading,
  } = useQuery(query, {
    variables: {
      input: {
        search: searchQueryInput,
        favoritesFirst: true,
        omit: value,
        first: 15,
        only: props.only,
      },
    },
  })

  // `ServiceLabelFilterContainer` only uses the ref to anchor its popover, and
  // it types it as `Ref<HTMLElement>`; the field hands back a concrete
  // element ref, so the widening is done here rather than in the picker.
  const fieldRef = useRef<HTMLInputElement>(null)
  const anchorRef = fieldRef as React.Ref<HTMLElement>
  const searchResults = _.get(data, 'services.nodes', []).filter(
    ({ id }: { id: string }) => !value.includes(id),
  )

  const queryErrorMsg = allErrors(queryError)
    .map((e) => e.message)
    .join('\n')

  let placeholderMsg = null
  if (queryErrorMsg) {
    placeholderMsg = null
  } else if ((!data && loading) || searchQueryInput !== searchUserInput) {
    placeholderMsg = 'Loading...'
  } else if (searchResults.length === 0) {
    placeholderMsg = 'No services found'
  }

  // debounce search query as user types
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchQueryInput(searchUserInput)
    }, DEBOUNCE_DELAY)

    return () => clearTimeout(t)
  }, [searchUserInput])

  const { labelKey, labelValue } = getServiceFilters(searchUserInput)

  const addAll = (e: MouseEvent<HTMLButtonElement>): void => {
    e.stopPropagation()
    e.preventDefault()
    const resultIDs = searchResults.map((s: { id: string }) => s.id)

    props.onChange(
      _.uniq([...value, ...resultIDs]).slice(0, CREATE_ALERT_LIMIT),
    )
  }

  const selectedServiceChips = value.map((id) => {
    return (
      <ServiceChip
        key={id}
        clickable={false}
        id={id}
        className='m-0.5'
        onClick={(e): void => e.preventDefault()}
        onDelete={(): void => props.onChange(value.filter((v) => v !== id))}
      />
    )
  })

  const notice = (
    <Typography
      variant='body1'
      component='p'
      className='w-full self-center text-center leading-[9em]'
    >
      Select services using the search box below
    </Typography>
  )

  return (
    <div
      className='flex h-full flex-col justify-start'
      // Keeps the whole picker (label, chip tray, search, results) inside the
      // dialog's scrollable form.
    >
      <FormLabel>
        {`Selected Services (${value.length})`}
        {value.length >= CREATE_ALERT_LIMIT && ' - Maximum number allowed'}
      </FormLabel>
      <FormControl fullWidth error={Boolean(props.error)}>
        <div
          data-cy='service-chip-container'
          className='h-36 overflow-auto border border-line-strong p-1'
        >
          {value.length > 0 ? selectedServiceChips : notice}
        </div>
        {Boolean(props.error) && (
          <FormHelperText>
            {props.error?.message.replace(/^./, (str) => str.toUpperCase())}
          </FormHelperText>
        )}
      </FormControl>

      <TextField
        fullWidth
        label='Search'
        name='serviceSearch'
        value={searchUserInput}
        className='mt-4'
        onChange={(value): void => setSearchUserInput(value)}
        inputRef={fieldRef}
        startAdornment={<SearchIcon className='text-ink-soft' />}
        endAdornment={
          <span className='flex items-center'>
            {searchResults.length > 0 && value.length < CREATE_ALERT_LIMIT && (
              <Chip
                className='mr-1'
                color='primary' // for white text
                component='button'
                label='Add All'
                size='small'
                icon={<Add className='h-3.5 w-3.5' />}
                onClick={addAll}
              />
            )}
            <ServiceLabelFilterContainer
              value={{ labelKey, labelValue }}
              onChange={({ labelKey, labelValue }): void =>
                setSearchUserInput(labelKey ? `${labelKey}=${labelValue}` : '')
              }
              onReset={(): void => setSearchUserInput('')}
              anchorRef={anchorRef}
            />
          </span>
        }
      />
      <div className='min-h-0 flex-grow'>
        <div className='flex-1 overflow-auto'>
          <List data-cy='service-select' aria-label='select service options'>
            {Boolean(queryErrorMsg) && (
              <ListItem>
                <Typography color='error'>{queryErrorMsg}</Typography>
              </ListItem>
            )}
            {searchResults.map((service: Service) => (
              <ListItemButton
                data-cy='service-select-item'
                key={service.id}
                disabled={value.length >= CREATE_ALERT_LIMIT}
                onClick={(): void =>
                  onChange([
                    ...value.filter((id: string) => id !== service.id),
                    service.id,
                  ])
                }
              >
                <ListItemText primary={service.name} />
                {service.isFavorite && (
                  <ListItemIcon>
                    <FavoriteIcon />
                  </ListItemIcon>
                )}
              </ListItemButton>
            ))}

            {Boolean(placeholderMsg) && (
              <ListItem>
                <ListItemText secondary={placeholderMsg} />
              </ListItem>
            )}
          </List>
        </div>
      </div>
    </div>
  )
}
