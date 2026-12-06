/**
 * GoAlert's icon set.
 *
 * `generated.ts` is machine-generated from the `@mui/icons-material` and
 * `mdi-material-ui` path data (see the header comment there); `components/Icons`
 * holds the handful of app-specific wrappers built on top of it.
 *
 * `Add` and `Warning` resolve to the app wrappers rather than the raw glyphs,
 * because that is what the call sites expect.
 */
export type { IconProps } from './svg'
export { makeIcon } from './svg'

/*
 * Everything in the generated set except `Add` and `Warning`, whose app
 * wrappers (from `components/Icons`) win.
 */
export {
  AccountMinus,
  AccountMultiplePlus,
  AccountPlus,
  AccountSwitch,
  AddAlarm,
  ArrowDropDown,
  ArrowUpward,
  AutoFixHigh,
  BrokenImage,
  Build,
  Check,
  CheckCircleOutline,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  Close,
  CompareArrows,
  ContentCopy,
  Delete,
  DeveloperBoard,
  DragHandle,
  Edit,
  Error,
  ExpandLess,
  ExpandMore,
  Favorite,
  FavoriteBorder,
  Filter,
  FilterList,
  Flowtype,
  Group,
  GroupAdd,
  Info,
  InfoOutlined,
  KeyboardArrowDown,
  KeyboardArrowUp,
  Layers,
  LockOpen,
  Logout,
  Menu,
  MoreHoriz,
  MdiChevronRight,
  MdiOpenInNew,
  Notifications,
  OpenInNew,
  Palette,
  Person,
  PersonAdd,
  Replay,
  RotateRight,
  Schedule,
  Search,
  SentimentDissatisfied,
  SentimentVeryDissatisfied,
  SettingsPhone,
  ThumbDownOffAlt,
  Today,
  Visibility,
  VisibilityOff,
  VpnKey,
  Webhook,
  WizardHat,
} from './generated'

export { Add, Trash, Warning } from './components/Icons'
export type { WarningProps } from './components/Icons'

/*
 * The dynamic-lookup map lives in `generated.ts`; re-export it so call sites
 * can resolve an icon from a string via `../icons`.
 */
export { iconByName } from './generated'
