/**
 * Tailwind component library.
 *
 * These replace the ~160 files' worth of MUI usage. Every component keeps
 * MUI's prop names where practical so the migration is mostly a change of
 * import path, and every one of them is dependency-free (React + the
 * `ga-*` component classes in `styles/tailwind.css`).
 */

export { default as Alert, AlertTitle } from './Alert'
export type { AlertProps, AlertSeverity, AlertVariant } from './Alert'

export { default as Avatar } from './Avatar'
export type { AvatarProps } from './Avatar'

export { default as Badge } from './Badge'
export type { BadgeProps } from './Badge'

export { default as Box } from './Box'
export type { BoxProps } from './Box'

export { default as Button } from './Button'
export type {
  ButtonProps,
  ButtonColor,
  ButtonSize,
  ButtonVariant,
} from './Button'

export { default as Card } from './Card'
export type { CardProps } from './Card'

export { default as CardActions } from './CardActions'
export type { CardActionsProps } from './CardActions'

export { default as CardContent } from './CardContent'
export type { CardContentProps } from './CardContent'

export { default as CardHeader } from './CardHeader'
export type { CardHeaderProps } from './CardHeader'

export { default as Checkbox } from './Checkbox'
export type { CheckboxProps } from './Checkbox'

/**
 * The app's disclosure primitive. It lives in `lists/` rather than here because
 * it is list-specific; re-exported from the barrel so feature pages can import
 * everything from `../ui`.
 */
export { default as Collapse } from '../lists/Collapse'
export type { CollapseProps } from '../lists/Collapse'

export { default as Chip } from './Chip'
export type { ChipProps } from './Chip'

export { default as CircularProgress, default as Spinner } from './Spinner'
export type { SpinnerProps } from './Spinner'

export { default as Dialog } from './Dialog'
export type { DialogProps, DialogMaxWidth } from './Dialog'

export { default as DialogActions } from './DialogActions'
export type { DialogActionsProps } from './DialogActions'

export { default as DialogContent } from './DialogContent'
export type { DialogContentProps } from './DialogContent'

export { default as DialogContentText } from './DialogContentText'
export type { DialogContentTextProps } from './DialogContentText'

export { default as DialogTitle } from './DialogTitle'
export type { DialogTitleProps } from './DialogTitle'

export { default as Divider } from './Divider'
export type { DividerProps } from './Divider'

export { default as FormControl } from './FormControl'
export type { FormControlProps } from './FormControl'

export { default as FormControlLabel } from './FormControlLabel'
export type { FormControlLabelProps } from './FormControlLabel'

export { default as FormGroup } from './FormGroup'
export type { FormGroupProps } from './FormGroup'

export { default as FormHelperText } from './FormHelperText'
export type { FormHelperTextProps } from './FormHelperText'

export { default as FormLabel } from './FormLabel'
export type { FormLabelProps } from './FormLabel'

export { default as Grid } from './Grid'
export type {
  GridProps,
  GridBreakpoint,
  GridBreakpointValue,
  GridSpacing,
} from './Grid'

export { default as Hidden } from './Hidden'
export type { HiddenProps, HiddenBreakpoint } from './Hidden'

export { default as IconButton } from './IconButton'
export type { IconButtonProps } from './IconButton'

export { default as List } from './List'
export type { ListProps } from './List'

export { default as ListItem } from './ListItem'
export type { ListItemProps } from './ListItem'

export { default as ListItemAvatar } from './ListItemAvatar'
export type { ListItemAvatarProps } from './ListItemAvatar'

export { default as ListItemButton } from './ListItemButton'
export type { ListItemButtonProps } from './ListItemButton'

export { default as ListItemIcon } from './ListItemIcon'
export type { ListItemIconProps } from './ListItemIcon'

export { default as ListItemSecondaryAction } from './ListItemSecondaryAction'
export type { ListItemSecondaryActionProps } from './ListItemSecondaryAction'

export { default as ListItemText } from './ListItemText'
export type { ListItemTextProps } from './ListItemText'

export { default as ListSubheader } from './ListSubheader'
export type { ListSubheaderProps } from './ListSubheader'

export { default as Menu } from './Menu'
export type { MenuProps } from './Menu'

export { default as MenuItem } from './MenuItem'
export type { MenuItemProps } from './MenuItem'

export { default as Select } from './Select'
export type { SelectProps } from './Select'

/**
 * Exported as `Radio` because that is MUI's name and every call site uses it.
 */
export { default as Radio } from './Radio'
export type { RadioProps } from './RadioGroupContext'

export { default as RadioGroup, useRadioGroup } from './RadioGroup'
export type { RadioGroupProps } from './RadioGroup'
export type { RadioGroupContextValue } from './RadioGroupContext'
export { default as RadioGroupContext } from './RadioGroupContext'

export { default as Skeleton } from './Skeleton'
export type { SkeletonProps, SkeletonVariant } from './Skeleton'

export { default as Stack } from './Stack'
export type { StackProps } from './Stack'

export { default as StepIcon } from './StepIcon'
export type { StepIconProps, StepIconStatus } from './StepIcon'

export { default as Switch } from './Switch'
export type { SwitchProps } from './Switch'

export { default as TextField } from './TextField'
export { isTextFieldEvent } from './TextField'
export type {
  TextFieldProps,
  TextFieldInputProps,
  TextFieldChangeEvent,
  TextFieldEventHandler,
  TextFieldEventParam,
  TextFieldChangeEventOnly,
  TextFieldVariant,
} from './TextField'

export { default as Tooltip } from './Tooltip'
export type { TooltipProps, TooltipPlacement } from './Tooltip'

export { default as Typography } from './Typography'
export type {
  TypographyProps,
  TypographyVariant,
  TypographyColor,
} from './Typography'

export {
  BREAKPOINTS,
  BREAKPOINT_ORDER,
  mediaQueryDown,
  mediaQueryUp,
  useBreakpoint,
  useIsMobile,
  useMediaQuery,
} from './useMediaQuery'
export type { Breakpoint } from './useMediaQuery'

export { useIsWidthDown, useIsWidthUp } from './useWidth'

export { cx } from './util'
export { MARGIN_LEFT_CLASSES } from './util'
export type { Color, Severity, Spacing } from './util'
