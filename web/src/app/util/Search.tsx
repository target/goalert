import React, { useRef, useState } from 'react'
import p from 'prop-types'
import { IconButton, TextField } from '../ui'
import type { TextFieldChangeEvent, TextFieldEventParam } from '../ui/TextField'
import { Close, Search as SearchIcon } from '../icons'
import { DEBOUNCE_DELAY } from '../config'
import AppBarSearchContainer from './AppBarSearchContainer'
import { useURLParam } from '../actions'

export interface SearchProps {
  endAdornment?: React.ReactNode
  transition?: boolean
  fullWidth?: boolean
}

/*
 * Renders a search text field that utilizes the URL params to regulate
 * what data to display.
 *
 * Mobile-first: below `md` the field collapses to a search icon button that
 * opens a full-width overlay row, and at `md` and up the field is permanently
 * inline. `md:flex` / `md:hidden` does the switching, so no JS breakpoint hook
 * is involved.
 *
 * `data-cy='search-field'`, `data-cy='open-search'` and `data-cy='close-search'`
 * are preserved, along with `name='search'`: the Cypress specs type into
 * `input[name=search]` and click the two buttons by name.
 */
export default function Search(props: SearchProps): React.JSX.Element {
  const [searchParam, setSearchParam] = useURLParam<string>('search', '')
  // track the last value so we know if it changed externally
  // or from a local event so we don't lose typed characters.
  const [prevParamValue, setPrevParamValue] = useState(searchParam)

  const [search, setSearch] = useState<string>('')
  const [showMobile, setShowMobile] = useState(Boolean(search))
  const fieldRef = useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    if (prevParamValue !== searchParam) {
      setSearch(searchParam)
    }
  }, [searchParam])

  // When typing, we setup a debounce before updating the URL.
  React.useEffect(() => {
    const t = setTimeout(() => {
      setSearchParam(search)
      setPrevParamValue(search)
    }, DEBOUNCE_DELAY)

    return () => clearTimeout(t)
  }, [search])

  function renderTextField(): React.JSX.Element {
    return (
      <TextField
        inputRef={fieldRef}
        startAdornment={<SearchIcon aria-hidden />}
        endAdornment={props.endAdornment || undefined}
        data-cy='search-field'
        placeholder='Search'
        name='search'
        aria-label='Search'
        fullWidth={props.fullWidth}
        value={search}
        onChange={(e: TextFieldEventParam) =>
          setSearch((e as TextFieldChangeEvent).target.value)
        }
        className={
          (props.transition ?? true)
            ? 'w-full min-w-40 sm:min-w-44 md:min-w-64'
            : 'w-full'
        }
      />
    )
  }

  function renderMobile(): React.JSX.Element {
    return (
      <React.Fragment>
        <AppBarSearchContainer>
          <IconButton
            aria-label='Search'
            data-cy='open-search'
            onClick={() => setShowMobile(true)}
          >
            <SearchIcon aria-hidden />
          </IconButton>
        </AppBarSearchContainer>

        {/* The expanded search row overlays the app bar below md. */}
        {(showMobile || Boolean(search)) && (
          <div
            className='absolute top-full right-0 left-0 z-30 flex w-full items-center
              gap-1 border-b border-line bg-surface px-1 py-1 shadow-sm md:hidden'
          >
            <IconButton
              aria-label='Cancel'
              data-cy='close-search'
              onClick={() => {
                // cancel search and close the bar
                setSearch('')
                setShowMobile(false)
              }}
            >
              <Close aria-hidden />
            </IconButton>
            <div className='min-w-0 flex-1'>{renderTextField()}</div>
          </div>
        )}
      </React.Fragment>
    )
  }

  return (
    <React.Fragment>
      <span className='hidden w-full min-w-0 md:flex'>{renderTextField()}</span>
      <span className='relative flex w-full items-center md:hidden'>
        {renderMobile()}
      </span>
    </React.Fragment>
  )
}

Search.propTypes = {
  endAdornment: p.node,
  transition: p.bool,
  fullWidth: p.bool,
}
