import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  ReactNode,
  ReactElement,
} from 'react'
import { Alert, TextField, isTextFieldEvent, cx } from '../ui'
import { Check, ChevronDown, Close } from '../icons'

interface SelectOption {
  icon?: ReactElement
  subText?: string
  isCreate?: boolean
  label: string
  value: string
}

interface CommonSelectProps {
  fullWidth?: boolean
  disabled?: boolean
  error?: boolean
  isLoading?: boolean
  label?: string
  noOptionsText?: ReactNode
  noOptionsError?: Error
  name?: string
  required?: boolean
  formatInputOnChange?: (value: string) => string
  onInputChange?: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  clientSideFilter?: boolean
  disableCloseOnSelect?: boolean
  optionsLimit?: number
  helperText?: ReactNode
}

interface SingleSelectProps {
  multiple: false
  value: SelectOption | null
  onChange: (value: SelectOption | null) => void
}

interface MultiSelectProps {
  multiple: true
  value: SelectOption[]
  onChange: (value: SelectOption[]) => void
}

/**
 * MaterialSelect is the search-as-you-type select used across the app.
 *
 * It replaces MUI's `Autocomplete`: a plain text input plus a popover list of
 * options, with single- and multi-select modes. The `data-cy` hooks Cypress
 * relies on (`material-select`, `search-select-input`, `search-select-item`,
 * `select-dropdown`, `multi-value`) are unchanged.
 */
export default function MaterialSelect(
  props: CommonSelectProps & (MultiSelectProps | SingleSelectProps),
): JSX.Element {
  const {
    fullWidth,
    disabled,
    error,
    isLoading,
    label,
    multiple,
    name,
    noOptionsText,
    noOptionsError,
    onChange,
    formatInputOnChange = (val) => val,
    onInputChange = () => {},
    options: _options,
    placeholder,
    required,
    value,
    clientSideFilter,
    disableCloseOnSelect,
    optionsLimit,
  } = props

  const generatedID = useId()
  const rootRef = useRef<HTMLSpanElement>(null)
  const listID = generatedID + '-list'

  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(false)

  // getInputLabel will return the label of the current value.
  //
  // If in multi-select mode an empty string is always returned as selected
  // values are never preserved in the input field (they are chips instead).
  const getInputLabel = (): string =>
    multiple || Array.isArray(value) ? '' : value?.label || ''

  const [inputValue, _setInputValue] = useState(getInputLabel())

  const setInputValue = (input: string): void => {
    const formattedInput = formatInputOnChange(input)
    _setInputValue(formattedInput)
    onInputChange(formattedInput)
  }

  useEffect(() => {
    if (!focus) setInputValue(getInputLabel())
    if (multiple) return
    if (!value) setInputValue('')
  }, [value, multiple, focus])

  // Close the dropdown on an outside click, matching the popover behavior of
  // the MUI Autocomplete this replaces.
  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: MouseEvent): void => {
      const root = rootRef.current
      if (
        root &&
        event.target instanceof Node &&
        !root.contains(event.target)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [open])

  function isSelected(val: string): boolean {
    if (!value) return false

    if (Array.isArray(value)) {
      return value.some((opt) => opt.value === val)
    }

    return val === value.value
  }

  // Ensure the current value is present within the options array.
  const options = useMemo((): SelectOption[] => {
    let list = _options.slice()
    const optVals = list.map((o) => o.value)
    if (value && !multiple && !optVals.includes(value.value)) {
      list = list.concat(value)
    }
    if (value && multiple) {
      list = list.concat(value)
    }

    if (clientSideFilter && inputValue) {
      const needle = inputValue.toLowerCase()
      list = list.filter(
        (o) => o.label.toLowerCase().includes(needle) || o.value === inputValue,
      )
      if (optionsLimit) list = list.slice(0, optionsLimit)
    }
    return list
  }, [_options, value, multiple, clientSideFilter, inputValue, optionsLimit])

  const selectedValues: SelectOption[] = multiple ? value : value ? [value] : []

  function selectOption(option: SelectOption): void {
    if (multiple && !disableCloseOnSelect) {
      setInputValue('') // clear input so user can keep typing to select another item
    } else {
      setOpen(false)
      if (multiple) {
        setInputValue('')
      } else if (value) {
        setInputValue(option.isCreate ? option.value : option.label)
      }
    }

    if (multiple) {
      const existing = selectedValues.filter((o) => o.value !== option.value)
      // NOTE typeof selected switches based on multiple; ts can't infer this
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange(existing.concat(option) as any as SelectOption[])
    } else {
      // NOTE typeof selected switches based on multiple; ts can't infer this
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      onChange(option as any)
    }
  }

  function clear(): void {
    setInputValue('')
    if (multiple) return

    // The MUI version kept the option selected and merely emptied the input;
    // blur is what restored the label.
    const previous = Array.isArray(value) ? value[value.length - 1] : value
    if (previous) setInputValue(previous.label)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onChange(null as any)
    setOpen(true)
  }

  function removeValue(option: SelectOption): void {
    if (!multiple || !Array.isArray(value)) return
    const remaining = value.filter((o) => o.value !== option.value)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    onChange(remaining as any)
  }

  function removeLastValue(): void {
    if (!multiple || !Array.isArray(value) || value.length === 0) return
    removeValue(value[value.length - 1])
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === 'Escape') {
      setOpen(false)
      return
    }

    // Backspace on an empty multi-select input removes the last chip, which is
    // how the field gets cleared one value at a time.
    if (
      event.key === 'Backspace' &&
      multiple &&
      !inputValue &&
      selectedValues.length > 0
    ) {
      removeLastValue()
    }
  }

  const showNoOptions = open && options.length === 0
  const showDropdown = open && (options.length > 0 || showNoOptions)

  return (
    <span
      ref={rootRef}
      className={cx('block', fullWidth ? 'w-full' : 'inline-block')}
      data-cy='material-select'
      data-cy-ready={!isLoading}
    >
      <span className='relative block' data-cy='search-select'>
        <TextField
          fullWidth
          label={label}
          placeholder={placeholder}
          helperText={props.helperText}
          error={error}
          disabled={disabled}
          required={required}
          value={inputValue}
          onChange={(event) => {
            const value = isTextFieldEvent(event) ? event.target.value : event
            setInputValue(value)
            setOpen(true)
          }}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          onKeyDown={handleKeyDown}
          name={name}
          inputProps={{
            'data-cy': 'search-select-input',
            role: 'combobox',
            'aria-controls': listID,
            'aria-expanded': showDropdown,
            'aria-autocomplete': 'list',
          }}
          endAdornment={
            !disabled && (
              <React.Fragment>
                {inputValue && !required && (
                  <button
                    type='button'
                    aria-label='Clear'
                    className='cursor-pointer text-ink-faint hover:text-ink'
                    onClick={clear}
                  >
                    <Close className='h-4 w-4' />
                  </button>
                )}
                <button
                  type='button'
                  aria-label='Open'
                  className='cursor-pointer text-ink-faint hover:text-ink'
                  onClick={() => {
                    if (showDropdown) setOpen(false)
                    else setOpen(true)
                  }}
                >
                  <ChevronDown className='h-4 w-4' />
                </button>
              </React.Fragment>
            )
          }
        />
      </span>

      {multiple && selectedValues.length > 0 && (
        <span className='mt-1 flex flex-wrap gap-1'>
          {selectedValues.map((option) => (
            <span
              key={option.value}
              data-cy='multi-value'
              className={cx(
                'ga-chip',
                'inline-flex items-center gap-1 border border-line bg-surface-2 text-ink',
              )}
            >
              <span className='min-w-0 truncate'>{option.label}</span>
              <button
                type='button'
                aria-label='Delete'
                className='-mr-1 inline-flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full text-ink-faint hover:bg-line hover:text-ink'
                onClick={(): void => removeValue(option)}
              >
                <Close aria-hidden className='h-4 w-4' />
              </button>
            </span>
          ))}
        </span>
      )}

      {showDropdown && (
        <ul
          id={listID}
          role='listbox'
          data-cy='select-dropdown'
          className='absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-line bg-surface py-1 shadow-lg'
        >
          {showNoOptions ? (
            <li className='px-3 py-2 text-sm text-ink-soft'>
              {noOptionsError ? (
                <Alert severity='error'>{noOptionsError.message}</Alert>
              ) : (
                noOptionsText
              )}
            </li>
          ) : (
            options.map((option) => (
              <li
                key={option.value}
                role='option'
                aria-selected={isSelected(option.value)}
                data-cy='search-select-item'
                className={cx(
                  'flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm break-words whitespace-pre-wrap hover:bg-surface-2',
                  isSelected(option.value) && 'bg-surface-2',
                )}
                // onMouseDown rather than onClick so the option is selected
                // before the input blurs.
                onMouseDown={() => selectOption(option)}
              >
                <span className='min-w-0'>
                  <span className='block truncate text-ink'>
                    {option.label}
                  </span>
                  {option.subText && (
                    <span className='block truncate text-xs text-ink-soft'>
                      {option.subText}
                    </span>
                  )}
                </span>
                {option.icon && <span className='shrink-0'>{option.icon}</span>}
                {disableCloseOnSelect && isSelected(option.value) && (
                  <span className='shrink-0 text-info'>
                    <Check />
                  </span>
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </span>
  )
}
