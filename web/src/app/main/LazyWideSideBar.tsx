import { lazy } from 'react'
import WideSideBar from './WideSideBar'

/*
 * The side bar is code-split (it pulls in every nav icon and the session
 * config), so it is lazily loaded from the shell.
 */
const LazyWideSideBar = lazy(() => Promise.resolve({ default: WideSideBar }))

export default LazyWideSideBar
