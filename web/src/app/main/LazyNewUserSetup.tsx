import { lazy } from 'react'
import NewUserSetup from './components/NewUserSetup'

/** Code-split "first login" setup dialog (kept out of the main bundle). */
const LazyNewUserSetup = lazy(() => Promise.resolve({ default: NewUserSetup }))

export default LazyNewUserSetup
